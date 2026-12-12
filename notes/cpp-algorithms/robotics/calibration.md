# Калибровка и фильтрация показаний

[Читать на сайте с интерактивами](https://yaroslav-yarik.github.io/cpm-robotics-programming/robotics/calibration.html).

[Оглавление](../README.md) · Прикладные алгоритмы

Датчик высоты выдаёт число АЦП. Если площадка находится на высоте `0 см`, датчик показывает `140`, а на высоте `20 см` — `540`. Калибровка связывает показание с высотой. Фильтр обрабатывает уже целый ряд показаний и сглаживает шум или подавляет отдельные выбросы.

## Калибровка по двум точкам

Предположим, что характеристика датчика линейна на рабочем участке. Пусть `raw₁, raw₂` — показания для двух известных значений `value₁, value₂`. Доля пути от первого показания до второго равна `(raw − raw₁) / (raw₂ − raw₁)`. Ту же долю берём от разности известных значений.

```text
value = value₁ + (raw − raw₁) · (value₂ − value₁) / (raw₂ − raw₁)
```

Для `raw = 340` доля равна `(340 − 140) / 400 = 0,5`, высота равна `10 см`. Для `raw = 140` формула возвращает `0 см`, а для `raw = 540` — `20 см`.

Показания опорных точек должны различаться. Коэффициент может быть отрицательным, если при росте измеряемой величины показание уменьшается. За пределами отрезка формула продолжает прямую. Если датчик там работает нелинейно, нужны другие опорные точки или другая модель. Границы результата применяют по условию задачи.

## Среднее и медиана в скользящем окне

На каждом шаге берём текущий отсчёт и два предыдущих. Пока отсчётов меньше трёх, берём все доступные. Среднее — сумма, делённая на размер окна. Для медианы упорядочиваем отсчёты и берём средний элемент, а при чётном размере — среднее двух средних. В отличие от окна вокруг текущего отсчёта, такое окно можно использовать в реальном времени, поскольку ему нужны только имеющиеся данные.

| Сырое показание | Высота, см | Окно | Среднее, см | Медиана, см |
|---:|---:|---|---:|---:|
| 300 | 8 | 8 | 8 | 8 |
| 320 | 9 | 8, 9 | 8,5 | 8,5 |
| 520 | 19 | 8, 9, 19 | 12 | 9 |
| 340 | 10 | 9, 19, 10 | 12,67 | 10 |
| 360 | 11 | 19, 10, 11 | 13,33 | 11 |
| 380 | 12 | 10, 11, 12 | 11 | 11 |

Одиночный скачок до `19` сдвигает среднее во всех окнах, в которые попал. Для трёх отсчётов медиана выбирает одно из обычных значений, если выброс только один и он расположен с края упорядоченного ряда. При настоящем резком изменении оба фильтра могут запаздывать. Если вместо единичного скачка несколько необычных отсчётов идут подряд, медиана тоже может их пропустить.

<!-- interactive -->

## Реализация окна из трёх отсчётов

В примере функция возвращает калиброванное значение и оба результата фильтрации на каждом шаге. В расчётах используем дробные числа и округляем только при выводе. Значения опорных точек на входе различны.

**C++17**

```cpp
#include <algorithm>
#include <array>
#include <cstddef>
#include <deque>
#include <vector>

using std::array;
using std::deque;
using std::size_t;
using std::sort;
using std::vector;

struct Reading {
    double calibrated;
    double mean;
    double median;
};

vector<Reading> filter_samples(const vector<double>& samples,
                               double raw_low, double raw_high,
                               double value_low, double value_high) {
    double scale = (value_high - value_low) / (raw_high - raw_low);
    deque<double> window;
    vector<Reading> result;
    result.reserve(samples.size());

    for (double raw : samples) {
        double calibrated = value_low + (raw - raw_low) * scale;
        window.push_back(calibrated);
        if (window.size() > 3) {
            window.pop_front();
        }

        double sum = 0.0;
        array<double, 3> ordered{};
        size_t count = window.size();
        for (size_t i = 0; i < count; ++i) {
            ordered[i] = window[i];
            sum += window[i];
        }
        sort(ordered.begin(), ordered.begin() + count);

        double median = (ordered[(count - 1) / 2] + ordered[count / 2]) / 2.0;
        result.push_back({calibrated, sum / count, median});
    }
    return result;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
from collections import deque


def filter_samples(samples, raw_low, raw_high, value_low, value_high):
    scale = (value_high - value_low) / (raw_high - raw_low)
    window = deque(maxlen=3)
    result = []

    for raw in samples:
        calibrated = value_low + (raw - raw_low) * scale
        window.append(calibrated)
        ordered = sorted(window)
        count = len(ordered)
        median = (ordered[(count - 1) // 2] + ordered[count // 2]) / 2
        result.append((calibrated, sum(window) / count, median))
    return result
```

</details>

Для фиксированного окна из трёх элементов время равно `O(n)`, дополнительная память без результата — `O(1)`. Для окна длины `w` сортировка копии на каждом шаге даёт до `O(n · w log w)` времени и `O(w)` памяти. Если нужно только среднее, можно хранить текущую сумму и на каждом шаге прибавлять новый отсчёт и вычитать ушедший. Тогда время для всего ряда равно `O(n)`. У одной входной точки среднее и медиана совпадают с её калиброванным значением. У пустого ряда нет выходных значений.
