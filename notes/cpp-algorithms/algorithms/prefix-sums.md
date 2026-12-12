# Префиксные суммы

[Читать на сайте с интерактивами](https://yaroslav-yarik.github.io/cpm-robotics-programming/algorithms/prefix-sums.html).

[Оглавление](../README.md) · Базовые алгоритмы

## Как сложить участок одним вычитанием

Есть показания `[2, −5, 4]`. Нужно отвечать на вопросы вроде «Чему равна сумма со второго показания по третье?». Один запрос легко решить сложением. Если длинных участков много, одни и те же числа придётся складывать снова.

Посчитаем заранее суммы от начала массива. Начальный кусок называют **префиксом**. Запишем в `p[k]` сумму первых `k` элементов. Для пустого префикса `p[0] = 0`.

| Сколько взяли элементов, `k` | 0 | 1 | 2 | 3 |
|---|---:|---:|---:|---:|
| Что прибавили | — | 2 | −5 | 4 |
| Сумма первых `k`, `p[k]` | 0 | 2 | −3 | 1 |

Нужны элементы с индексами 1 и 2. Удобно записать этот участок как `[1, 3)`. Индекс 1 входит в участок, индекс 3 уже за его пределами.

В `p[3]` входят все три числа, в том числе лишнее первое. Оно целиком сидит в `p[1]`. Вычитаем и получаем `p[3] − p[1] = 1 − 2 = −1`. При прямом сложении выходит то же самое, `−5 + 4 = −1`.

![Под числами −5 и 4 выделен участок от границы p[1] до p[3]. Их разность равна −1.](../assets/algorithms/prefix-sums.svg)

<!-- interactive -->

В опыте поменяй среднее число. Какие суммы в таблице придётся пересчитать? А теперь поставь обе границы на 2. Получится пустой участок, поэтому одно и то же значение вычитается из себя.

### Что хранит код

В коде таблица `p` называется `prefix`. Она начинается с 0. Для каждого нового числа складываем его с последней записанной суммой. После `n` чисел получим `n + 1` границ. Нулевая ячейка позволяет запросить участок от начала без отдельного условия.

Для участка `[left, right)` берём **`prefix[right] − prefix[left]`**. Границы должны удовлетворять `0 ≤ left ≤ right ≤ n`. Например, чтобы взять до элемента с индексом 2 включительно, ставим `right = 3`.

Построение занимает `O(n)` времени и памяти. Запрос читает только две ячейки таблицы и занимает `O(1)`. Для `q` запросов суммарное время `O(n + q)`. Если на каждый запрос снова проходить по массиву, то в худшем случае выйдет `O(nq)`. При изменении исходного числа надо обновить все префиксные суммы, куда оно входит. В C++ и суммы префиксов, и ответы должны помещаться в `long long`.

**C++**

```cpp
#include <cstddef>
#include <vector>

using namespace std;

vector<long long> prefix_sums(const vector<long long>& values) {
    vector<long long> prefix{0};
    for (long long value : values) prefix.push_back(prefix.back() + value);
    return prefix;
}

long long range_sum(const vector<long long>& prefix, size_t left, size_t right) {
    return prefix[right] - prefix[left];
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
def prefix_sums(values):
    prefix = [0]
    for value in values:
        prefix.append(prefix[-1] + value)
    return prefix


def range_sum(prefix, left, right):
    return prefix[right] - prefix[left]
```

</details>

## Как сложить числа в прямоугольнике

Теперь показания лежат в таблице. Один прямоугольник можно просуммировать двумя циклами. Если запросов много, снова заранее сложим участки от начала. Здесь начало — верхний левый угол, а две границы задают, сколько первых строк и сколько первых столбцов берём.

В `p[i][j]` хранится сумма прямоугольника из первых `i` строк и первых `j` столбцов. При `i = 0` или `j = 0` в прямоугольнике нет чисел, поэтому первая строка и первый столбец таблицы сумм нулевые. Например, `p[1][2] = 1 + 2 = 3`.

```text
Исходная таблица       Префиксные суммы
  1   2   3              0   0   0   0
  4  -5   6              0   1   3   6
                         0   5   2  11
```

Как получить `p[2][2]`? В верхней строке уже посчитана сумма первых двух клеток, 3. Во второй строке слева накопилось `4 + (−5) = −1`. Вместе это 2. Так же устроен цикл. Он ведёт сумму текущей строки `row_sum` и прибавляет к ней готовый прямоугольник над ней.

### Как вырезать нужную часть

Нужны строки `[top, bottom)` и столбцы `[left, right)`. Начинаем с большого прямоугольника `p[bottom][right]`. Из него вычитаем всё выше нужных строк, `p[top][right]`, и всё левее нужных столбцов, `p[bottom][left]`. Левый верхний угол попал под оба вычитания. Чтобы убрать его ровно один раз, прибавляем `p[top][left]` обратно.

Возьмём обе строки и два правых столбца. В них лежат 2, 3, −5 и 6. По таблице получаем `11 − 0 − 5 + 0 = 6`. В коде та же формула собрана по полосам. Сначала `through_right` берёт нужные строки до столбца `right`. Затем `before_left` считает, сколько в тех же строках лежит до границы `left`. Их разность оставляет нужные столбцы.

У исходной таблицы `h` строк и `w` столбцов, все строки одной длины. Построение для положительных размеров занимает `O(hw)` времени. Таблица префиксов хранит `(h + 1)(w + 1)` чисел, а запрос читает четыре из них и занимает `O(1)`. Для запроса нужны границы `0 ≤ top ≤ bottom ≤ h` и `0 ≤ left ≤ right ≤ w`. В C++ промежуточные суммы, включая полосы, должны помещаться в `long long`.

**C++**

```cpp
#include <cstddef>
#include <vector>

using namespace std;

using Matrix = vector<vector<long long>>;

Matrix rectangle_prefix(const Matrix& values) {
    size_t rows = values.size(), column_count = values.empty() ? 0 : values[0].size();
    Matrix prefix(rows + 1, vector<long long>(column_count + 1));
    for (size_t row = 0; row < rows; ++row) {
        long long row_sum = 0;
        for (size_t col = 0; col < column_count; ++col) {
            row_sum += values[row][col];
            prefix[row + 1][col + 1] = prefix[row][col + 1] + row_sum;
        }
    }
    return prefix;
}

long long rectangle_sum(const Matrix& prefix, size_t top, size_t left,
                  size_t bottom, size_t right) {
    long long through_right = prefix[bottom][right] - prefix[top][right];
    long long before_left = prefix[bottom][left] - prefix[top][left];
    return through_right - before_left;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
def rectangle_prefix(values):
    rows, column_count = len(values), len(values[0]) if values else 0
    prefix = [[0] * (column_count + 1) for _ in range(rows + 1)]
    for row in range(rows):
        row_sum = 0
        for col in range(column_count):
            row_sum += values[row][col]
            prefix[row + 1][col + 1] = prefix[row][col + 1] + row_sum
    return prefix


def rectangle_sum(prefix, top, left, bottom, right):
    through_right = prefix[bottom][right] - prefix[top][right]
    before_left = prefix[bottom][left] - prefix[top][left]
    return through_right - before_left
```

</details>

Как по таблице получить одну клетку со значением −5? Здесь придётся вернуть вычтенный дважды угол.

<details>
<summary>Проверить ответ</summary>

Берём строки `[1, 2)` и столбцы `[1, 2)`. Сумма равна `p[2][2] − p[1][2] − p[2][1] + p[1][1] = 2 − 3 − 5 + 1 = −5`. Последняя единица возвращает угол в первой строке и первом столбце.

</details>

---

[← Двоичный поиск](binary-search.md) · [→ Два указателя и скользящее окно](two-pointers-and-window.md)
