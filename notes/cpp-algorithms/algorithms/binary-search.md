# Бинпоиск (двоичный поиск)

[Читать на сайте с интерактивами](https://yaroslav-yarik.github.io/cpm-robotics-programming/algorithms/binary-search.html).

[Оглавление](../README.md) · Базовые алгоритмы

## Как найти первую тройку

В массиве `[1, 3, 3, 7]` число 3 встречается дважды. Если нужно узнать, сколько здесь троек, удобно найти две позиции.

| Граница | Что ищем | Индекс |
|---|---|---|
| Нижняя | Первый элемент, который **больше или равен** 3 | 1 |
| Верхняя | Первый элемент, который **строго больше** 3 | 3 |

Тройки занимают индексы от 1 включительно до 3 исключительно. Их количество равно `3 − 1 = 2`. Для числа 4 обе границы равны 3, поэтому четвёрок в массиве нет. Если подходящего элемента нет, граница равна длине массива `n`. В пустом массиве она равна нулю.

### Почему можно отбросить половину

Массив отсортирован по неубыванию. Одинаковые значения могут стоять рядом. Посмотрим на поиск нижней границы тройки. Все элементы с индексом меньше `left` строго меньше цели. Все элементы с индексом `right` и больше подходят. Если `right` равен длине массива, справа пока нет элементов. Осталось проверить участок `[left, right)`.

| Проверяемый участок | Середина | Решение |
|---|---|---|
| `[0, 4)` | `values[2] = 3` | Тройка подходит. Ищем, есть ли подходящий элемент левее, `right = 2` |
| `[0, 2)` | `values[1] = 3` | Присваиваем `right = 1`. Индекс 1 становится новой правой границей |
| `[0, 1)` | `values[0] = 1` | Единица мала. Переходим к `left = 1` |

![Поиск проверяет позиции 2, 1 и 0. Ответом становится индекс 1.](../assets/algorithms/binary-search.svg)

<!-- interactive -->

Индекс середины позволяет сразу вычислить адрес элемента в непрерывном массиве C++. Для объекта размером 8 байтов элемент с индексом 2 начинается на 16 байтов дальше первого. В большом массиве последовательные проверки могут попасть в разные [строки кэша](../hardware/memory.md), поэтому длительность одного шага бывает разной.

Теперь `left == right == 1`. Это индекс первой тройки. Для верхней границы тройку считаем слишком маленькой и продолжаем поиск справа от неё.

В C++ функция ниже с параметром `find_upper = true` ищет верхнюю границу. Например, `first_boundary({1, 3, 3, 7}, 3)` вернёт 1, а `first_boundary({1, 3, 3, 7}, 3, true)` вернёт 3. В Python этим вызовам соответствуют `lower_bound` и `upper_bound`. Обе границы находятся за `O(log n)` времени с `O(1)` дополнительной памяти.

**C++**

```cpp
#include <cstddef>
#include <vector>

using namespace std;

using Int = long long;
using Numbers = vector<Int>;

size_t first_boundary(const Numbers& values, Int target, bool find_upper = false) {
    size_t left = 0, right = values.size();
    while (left < right) {
        size_t middle = left + (right - left) / 2;
        if (values[middle] < target || (find_upper && values[middle] == target)) {
            left = middle + 1;
        } else {
            right = middle;
        }
    }
    return left;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
def lower_bound(values, target):
    left, right = 0, len(values)
    while left < right:
        middle = left + (right - left) // 2
        if values[middle] < target:
            left = middle + 1
        else:
            right = middle
    return left


def upper_bound(values, target):
    left, right = 0, len(values)
    while left < right:
        middle = left + (right - left) // 2
        if values[middle] <= target:
            left = middle + 1
        else:
            right = middle
    return left
```

</details>

В стандартных библиотеках уже есть обе операции. В Python это `bisect_left` и `bisect_right` из модуля `bisect`. В C++ функции `lower_bound` и `upper_bound` возвращают итераторы. Чтобы получить индекс в векторе, вычти `values.begin()` из итератора. Для проверки наличия числа сначала убедись, что индекс меньше `values.size()`, и только затем сравни элемент с искомым числом.

<a id="bounds"></a>

### Сколько раз встречается число

В отсортированном массиве `[1, 3, 3, 7]` тройки занимают позиции 1 и 2. Первая граница указывает на первую тройку, вторая — на семёрку. Длина диапазона равна `3 − 1 = 2`. Для отсутствующей пятёрки обе границы укажут на семёрку. Если нужно только проверить наличие, в C++ достаточно `binary_search(values.begin(), values.end(), target)` из `<algorithm>`.

**C++**

```cpp
#include <algorithm>
#include <vector>

using namespace std;

auto count_equal(const vector<int>& values, int target) {
    auto first = lower_bound(values.begin(), values.end(), target);
    auto after = upper_bound(first, values.end(), target);
    return after - first;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
from bisect import bisect_left, bisect_right

def count_equal(values, target):
    first = bisect_left(values, target)
    after = bisect_right(values, target, lo=first)
    return after - first
```

</details>

<a id="answer"></a>

## Бинпоиск по ответу. Как найти минимальную вместимость

Нужно перевезти 11 одинаковых деталей не более чем за 3 рейса. Машина вместимостью 3 детали сделает четыре рейса. Машине вместимостью 4 хватит трёх. Ответ равен 4.

Двоичным поиском можно найти эту границу даже без готового массива. Если вместимости хватает, любая большая вместимость тоже подойдёт. Такое свойство называется **монотонностью**. Для проверяемой вместимости `middle` делим число деталей на неё нацело. Если остаток ненулевой, нужен ещё один рейс.

Число деталей `item_count` и лимит рейсов `batch_limit` должны быть положительными. Функция ищет вместимость от 1 до `item_count`. Верхняя граница заведомо подходит, потому что с такой вместимостью достаточно одного рейса. На каждом шаге мы уменьшаем диапазон примерно вдвое. При `n = item_count` время составляет `O(log n)`, дополнительная память — `O(1)`.

**C++**

```cpp
using namespace std;

using Int = long long;

Int min_batch_size(Int item_count, Int batch_limit) {
    Int left = 1, right = item_count;
    while (left < right) {
        Int middle = left + (right - left) / 2;
        Int batches_needed = item_count / middle + (item_count % middle != 0);
        if (batches_needed <= batch_limit) right = middle;
        else left = middle + 1;
    }
    return left;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
def min_batch_size(item_count, batch_limit):
    left, right = 1, item_count
    while left < right:
        middle = left + (right - left) // 2
        batches_needed = item_count // middle + (item_count % middle != 0)
        if batches_needed <= batch_limit:
            right = middle
        else:
            left = middle + 1
    return left
```

</details>

---

[← Сортировка и ключи](sorting.md) · [→ Префиксные суммы](prefix-sums.md)
