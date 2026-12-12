# Как выбрать порог детектора

[Читать на сайте с интерактивами](https://yaroslav-yarik.github.io/cpm-robotics-programming/robotics/detection.html).

[Оглавление](../README.md) · Прикладные алгоритмы

Датчик выдаёт яркость от 0 до 255. При значении не меньше `T` программа сообщает, что нашла метку. Для четырёх измерений мы заранее знаем правильные ответы.

| Яркость | Метка есть? | Решение при `T = 100` |
|---:|---|---|
| 40 | нет | верно, фон |
| 90 | да | пропуск |
| 90 | нет | верно, фон |
| 150 | да | верно, метка |

При яркости 90 встречаются оба ответа. Ни один порог не разделит эти два случая. Придётся выбрать, какая ошибка для задачи дороже.

## Два вида ошибок

**Ложное срабатывание** (FP) означает, что программа нашла метку на фоне. **Пропуск** (FN) означает, что она не заметила настоящую метку. Пусть за ложное срабатывание начисляют 1 штрафной балл, а за пропуск 3. При `T = 100` штраф равен 3. Если понизить порог до 90, обе записи яркости 90 пройдут проверку. Останется одно ложное срабатывание со штрафом 1.

<!-- interactive -->

## Как не пересматривать все измерения

Составим две таблицы частот. В ячейке `positive[b]` хранится число настоящих меток яркости `b`, в `negative[b]` — число фоновых измерений такой яркости.

При пороге 0 проходят все. Тогда FP равно числу фоновых измерений, FN равно нулю. При переходе от `b` к `b + 1` перестают проходить **все** измерения яркости `b`. Вычитаем `negative[b]` из FP и прибавляем `positive[b]` к FN. Все прочие ответы сохраняются.

Переберём пороги от 0 до 256 включительно. Последний позволяет отвергнуть вообще все измерения. При равном штрафе выберем меньший порог, поэтому обновляем ответ только при строгом улучшении. На наших данных минимальный штраф дают все пороги от 41 до 90. Получится именно 41.

Пары содержат яркость и признак наличия метки. Код рассчитан на запись длиной до миллиарда измерений.

**C++**

```cpp
#include <array>
#include <utility>
#include <vector>

using std::array;
using std::pair;
using std::vector;

int best_threshold(const vector<pair<int, bool>>& samples) {
    array<long long, 256> positive{}, negative{};
    long long false_alarms = 0, misses = 0;
    for (auto [brightness, is_mark] : samples) {
        if (is_mark) {
            ++positive[brightness];
        } else {
            ++negative[brightness];
            ++false_alarms;
        }
    }
    int best = 0;
    long long best_cost = false_alarms;
    for (int level = 0; level < 256; ++level) {
        false_alarms -= negative[level];
        misses += positive[level];
        long long cost = false_alarms + 3 * misses;
        if (cost < best_cost) {
            best_cost = cost;
            best = level + 1;
        }
    }
    return best;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
def best_threshold(samples):
    positive = [0] * 256
    negative = [0] * 256
    for brightness, is_mark in samples:
        if is_mark:
            positive[brightness] += 1
        else:
            negative[brightness] += 1
    false_alarms = best_cost = sum(negative)
    misses = best = 0
    for level in range(256):
        false_alarms -= negative[level]
        misses += positive[level]
        cost = false_alarms + 3 * misses
        if cost < best_cost:
            best_cost = cost
            best = level + 1
    return best
```

</details>

Для `n` измерений и `B` уровней яркости время равно `O(n + B)`, дополнительная память — `O(B)`. При миллиарде возможных уровней выгоднее [отсортировать наблюдения](signals.md) и обрабатывать группы одинаковых значений.

## Как проверить настройку

Выбранный порог зафиксируй и оцени на другой записи. Если там фон имеет яркость 60, а метка 120, при `T = 41` получим одно ложное срабатывание. Подбор нового порога по этим же двум примерам превратит контрольную запись в часть настройки. Для независимой оценки тогда понадобится ещё одна запись.

[Подсчёт частот](../algorithms/frequencies.md) · [Как выделить объекты на изображении](vision.md)
