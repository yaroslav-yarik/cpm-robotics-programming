# Обработка сигналов

[Читать на сайте с интерактивами](https://yaroslav-yarik.github.io/cpm-robotics-programming/robotics/signals.html).

[Оглавление](../README.md) · Прикладные алгоритмы

Датчик записал `4, 4, 9, 9, 4`. Сколько времени он держался на уровне 9? А если это кнопка и короткие скачки нужно пропускать? В обоих случаях важны соседи в записи. Отдельное число не показывает, что происходило до него и после.

## Где начинается и заканчивается серия

**Серия** — одинаковые значения подряд, от первого до последнего. Две четвёрки в начале и четвёрка в конце образуют разные серии, поскольку между ними стоят девятки.

| Индекс | 0 | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| Показание | 4 | 4 | 9 | 9 | 4 |
| Серия | A | A | B | B | C |

Серия девяток начинается на позиции 2. Позиция 4 уже в следующей серии, поэтому пишем `[2, 4)`. Правая граница такого **полуинтервала** исключена. Внутри два отсчёта, `4 − 2 = 2`.

`start` хранит начало серии. Когда `end` дошёл до позиции 2 и увидел девятку, записываем `(0, 2, 4)` и ставим `start = 2`. На позиции 4 записываем `(2, 4, 9)` и ставим `start = 4`. Последнюю серию `(4, 5, 4)` закрывает конец записи. Сначала проверяем, дошёл ли `end` до длины массива. Тогда `||` в C++ и `or` в Python позволяют пропустить обращение к несуществующему `values[end]`.

**C++**

```cpp
#include <cstddef>
#include <tuple>
#include <vector>

using namespace std;

using Run = tuple<size_t, size_t, int>;

vector<Run> runs(const vector<int>& values) {
    vector<Run> result;
    size_t start = 0;
    for (size_t end = 1; end <= values.size(); ++end) {
        if (end == values.size() || values[end] != values[start]) {
            result.emplace_back(start, end, values[start]);
            start = end;
        }
    }
    return result;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
def runs(values):
    result = []
    start = 0
    for end in range(1, len(values) + 1):
        if end == len(values) or values[end] != values[start]:
            result.append((start, end, values[start]))
            start = end
    return result
```

</details>

Для импульсов выше порога сначала сравни каждое число с порогом. Ряд `4, 8, 9, 4` после проверки `x > 6` превращается в `0, 1, 1, 0`. Разные числа `8` и `9` образуют один импульс `[1, 3)`. Если нужно видеть фон по обе стороны импульса, отдельно проверяй его границы.

На кольце последняя и первая ячейки соседние. Если серий больше одной и значения с обоих краёв равны, соедини первую и последнюю серии. Чтобы сохранить исходные индексы, можно записать их двумя полуинтервалами. Проход по ряду занимает `O(n)` времени.

## Подтверждение устойчивого сигнала

Нажимаем кнопку один раз, читаем `1, 0, 1, 1`. При нажатии контакты могут успеть замкнуться и разомкнуться несколько раз. Это называют **дребезгом**. Чтобы короткий скачок не считался отдельным нажатием, подождём одинаковых показаний подряд.

Будем помнить **кандидата** — последнее прочитанное значение, длину его серии и **подтверждённый уровень** — то, что сейчас отдаём на выход. Сначала подтверждённый уровень 0. Когда кандидат меняется, начинаем его серию с одного отсчёта. Если серия достигла `required_samples`, обновляем выход. Число нужных отсчётов должно быть положительным.

| Отсчёт | Кандидат | Длина серии | Подтверждённый уровень при двух отсчётах |
|---|---|---|---|
| `1` | 1 | 1 | 0 |
| `0` | 0 | 1 | 0 |
| `1` | 1 | 1 | 0 |
| `1` | 1 | 2 | 1 |

Две единицы на первом и третьем шагах разделены нулём, поэтому складывать их нельзя. Переход на уровень 1 подтверждается только на четвёртом шаге.

**C++**

```cpp
#include <cstddef>
#include <vector>

using namespace std;

vector<int> stable_levels(const vector<int>& samples,
                          size_t required_samples) {
    int confirmed_level = 0;
    int candidate_level = 0;
    size_t streak_length = 0;
    vector<int> result;
    for (int value : samples) {
        if (value != candidate_level) {
            candidate_level = value;
            streak_length = 0;
        }
        ++streak_length;
        if (streak_length == required_samples) {
            confirmed_level = candidate_level;
        }
        result.push_back(confirmed_level);
    }
    return result;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
def stable_levels(samples, required_samples):
    confirmed_level = candidate_level = 0
    streak_length = 0
    result = []
    for value in samples:
        if value != candidate_level:
            candidate_level, streak_length = value, 0
        streak_length += 1
        if streak_length == required_samples:
            confirmed_level = candidate_level
        result.append(confirmed_level)
    return result
```

</details>

![Показания кнопки 1, 0, 1, 1 и результат фильтра 0, 0, 0, 1.](../assets/io/debounce.svg)

<!-- interactive -->

В опыте выставь три одинаковых отсчёта подряд. При записи `1, 0, 1, 1` на выходе останется 0. Измени второй отсчёт на 1 и посмотри, на каком шаге теперь изменится выход.

Если опрашивать кнопку каждые 10 мс, между первым и третьим чтением пройдёт 20 мс. Фильтр видит только показания в моменты чтения. При неравных интервалах можно запоминать время первого появления кандидата и принимать новый уровень после нужной задержки. У записанного сигнала последним доступным моментом остаётся последний замер. [Пример Debounce, 2006–2016](https://github.com/arduino/Arduino/blob/1.8.13/build/shared/examples/02.Digital/Debounce/Debounce.ino) · [Откуда берутся отсчёты](../hardware/io.md)

Обработка `n` отсчётов занимает `O(n)` времени. Состояние фильтра занимает `O(1)` памяти сверх списка ответов.

## Как перебрать существенные пороги

Пусть запись `[4, 4, 9]`, а детектор выбирает элементы по правилу `x >= threshold`. Порог 5 оставит девятку. Пороги 6, 7, 8 и 9 оставят ту же девятку. Если для оценки важен только набор выбранных элементов, можно проверить по одному порогу на каждый набор.

| Порог | Какие элементы проходят | Сколько |
|---|---|---|
| `4` | `4, 4, 9` | 3 |
| `9` | `9` | 1 |
| `10` | ∅ | 0 |

После сортировки все одинаковые элементы стоят рядом. Для порога 4 берём начало группы четвёрок, индекс 0. Проходят все `3 − 0 = 3` элемента оттуда до конца массива. Для порога 9 начинаем на индексе 2 и получаем `3 − 2 = 1`. Отдельно проверяем максимум плюс один, чтобы был вариант, при котором никто не проходит.

**C++**

```cpp
#include <algorithm>
#include <cstddef>
#include <utility>
#include <vector>

using namespace std;

vector<pair<long long, size_t>>
threshold_counts(vector<long long> ordered) {
    sort(ordered.begin(), ordered.end());
    vector<pair<long long, size_t>> result;
    for (size_t index = 0; index < ordered.size(); ++index) {
        if (index == 0 || ordered[index] != ordered[index - 1]) {
            result.emplace_back(ordered[index], ordered.size() - index);
        }
    }
    if (!ordered.empty()) {
        result.emplace_back(ordered.back() + 1, 0);
    }
    return result;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
def threshold_counts(values):
    ordered = sorted(values)
    result = []
    for index, threshold in enumerate(ordered):
        if index == 0 or threshold != ordered[index - 1]:
            result.append((threshold, len(ordered) - index))
    if ordered:
        result.append((ordered[-1] + 1, 0))
    return result
```

</details>

Функции возвращают пары `(порог, количество)`. Для пустого массива список пуст. Сортировка и проход занимают `O(n log n)` времени при `n ≥ 2`. В C++ `max(values) + 1` должно помещаться в знаковый 64-битный тип. Если порог ограничен или при равной оценке нужен, например, наименьший порог, определяй представителя каждого промежутка по этому правилу. В примере для набора из одной девятки наименьший порог — 5.

<details>
<summary>Какие количества вернутся для значений 2, 5, 5?</summary>

При пороге 2 пройдут три элемента, при пороге 5 — два, при пороге 6 — ни одного.

</details>

---

[← Состояние и события](state-and-events.md) · [→ Клеточные карты и изображения](grids-and-images.md)
