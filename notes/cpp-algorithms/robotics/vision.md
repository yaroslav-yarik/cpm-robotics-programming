# Поиск областей на изображении

[Читать на сайте с интерактивами](https://yaroslav-yarik.github.io/cpm-robotics-programming/robotics/vision.html).

[Оглавление](../README.md) · Прикладные алгоритмы

На снимке нужна светлая метка. Камера присылает таблицу яркостей от `0` до `255`. Какие клетки относятся к метке и где её центр?

Возьмём порог `180`. Яркость `210` заменим на единицу, яркость `85` — на ноль. Яркость ровно `180` тоже пройдёт проверку `яркость ≥ порог`. Так получим **пороговую маску** — таблицу из нулей и единиц.

| y / x | 0 | 1 | 2 | 3 |
|---|---:|---:|---:|---:|
| 0 | 10 | 210 | 200 | 25 |
| 1 | 35 | 190 | 85 | 20 |
| 2 | 15 | 30 | 95 | 220 |

В маске строки будут `0110`, `0100` и `0001`. Три единицы в левом верхнем углу соприкасаются сторонами. Четвёртая стоит отдельно.

## Соседство и обход

Договоримся, куда можно шагнуть из клетки. Если разрешены четыре стороны, две единицы, которые касаются только углами, лежат в разных областях. Если разрешены ещё четыре диагонали, те же единицы уже образуют одну область. В примере и в коде используем четыре стороны.

Просматриваем маску построчно. Первую единицу видим в столбце 1 строки 0. Кладём её в очередь. Берём клетку с начала очереди и добавляем в конец подходящих соседей — справа `(2, 0)` и снизу `(1, 1)`. Если сосед уже добавлен, пропускаем его. Такой обход называют **обходом в ширину**, или `BFS`.

Ставим отметку сразу при добавлении. Иначе два соседних пикселя успеют добавить один и тот же третий пиксель до того, как дойдёт его очередь. Когда очередь опустела, область собрана. Если бы по соседям можно было дойти ещё куда-то, на таком пути обработанная клетка успела бы добавить следующую.

## Площадь, центр и рамка

Обозначим столбец через `x`, строку через `y`. Считаем их с нуля от верхнего левого угла. Положение пикселя пишем как `(x, y)`, а яркость читаем как `image[y][x]`, потому что в таблице сначала выбираем строку.

| Что ищем | Как посчитать для клеток `(1, 0)`, `(2, 0)` и `(1, 1)` |
|---|---|
| Площадь | Три клетки, значит площадь `3` |
| Центр | Усредняем столбцы и строки по отдельности. Получаем `((1 + 2 + 1)/3, (0 + 0 + 1)/3) = (4/3, 1/3)` |
| Рамка | Берём наименьшие и наибольшие координаты. Левый верхний угол `(1, 0)`, правый нижний — `(2, 1)` |

Границы рамки включены, поэтому её ширина — `max_x − min_x + 1`, высота — `max_y − min_y + 1`. Здесь у рамки четыре клетки, в том числе фоновая `(2, 1)`. У вогнутой области даже центр может попасть на фон. У одиночной клетки `(3, 2)` центр и оба угла рамки совпадают с самой клеткой.

<!-- interactive -->

Попробуй поднять порог. Какая из трёх яркостей `190`, `200` и `210` исчезнет первой? Отдельно сравни четыре стороны и восемь направлений, когда светлые пиксели касаются углами.

## Реализация

Отдельная маска здесь не нужна. Функция сравнивает яркость с порогом, как только проверяет пиксель. `visited` хранит отметки, `frontier` — очередь. При извлечении пикселя прибавляем его к площади и суммам координат, а также уточняем четыре границы рамки. Центр считаем после обхода. Все строки имеют равную длину. В C++ размеры помещаются в `int`, а площадь и суммы координат — в `long long`.

**C++17**

```cpp
#include <algorithm>
#include <array>
#include <queue>
#include <utility>
#include <vector>

using namespace std;

struct Region {
    long long area;
    double center_x, center_y;
    int min_x, min_y, max_x, max_y;
};

vector<Region> find_regions(const vector<vector<int>>& image, int threshold) {
    if (image.empty() || image[0].empty()) {
        return {};
    }
    int height = static_cast<int>(image.size());
    int width = static_cast<int>(image[0].size());
    vector<vector<bool>> visited(height, vector<bool>(width, false));
    const array<pair<int, int>, 4> moves{{{1, 0}, {-1, 0}, {0, 1}, {0, -1}}};
    vector<Region> regions;

    for (int start_y = 0; start_y < height; ++start_y) {
        for (int start_x = 0; start_x < width; ++start_x) {
            if (visited[start_y][start_x] || image[start_y][start_x] < threshold) {
                continue;
            }

            queue<pair<int, int>> frontier;
            frontier.emplace(start_x, start_y);
            visited[start_y][start_x] = true;
            Region region{0, 0.0, 0.0, start_x, start_y, start_x, start_y};
            long long sum_x = 0;
            long long sum_y = 0;

            while (!frontier.empty()) {
                auto [x, y] = frontier.front();
                frontier.pop();
                ++region.area;
                sum_x += x;
                sum_y += y;
                region.min_x = min(region.min_x, x);
                region.max_x = max(region.max_x, x);
                region.min_y = min(region.min_y, y);
                region.max_y = max(region.max_y, y);

                for (auto [dx, dy] : moves) {
                    int next_x = x + dx;
                    int next_y = y + dy;
                    if (next_x >= 0 && next_x < width && next_y >= 0 && next_y < height
                        && !visited[next_y][next_x] && image[next_y][next_x] >= threshold) {
                        frontier.emplace(next_x, next_y);
                        visited[next_y][next_x] = true;
                    }
                }
            }

            region.center_x = static_cast<double>(sum_x) / region.area;
            region.center_y = static_cast<double>(sum_y) / region.area;
            regions.push_back(region);
        }
    }
    return regions;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
from collections import deque


def find_regions(image, threshold):
    if not image or not image[0]:
        return []
    height, width = len(image), len(image[0])
    visited = [[False] * width for _ in range(height)]
    moves = [(1, 0), (-1, 0), (0, 1), (0, -1)]
    regions = []

    for start_y in range(height):
        for start_x in range(width):
            if visited[start_y][start_x] or image[start_y][start_x] < threshold:
                continue

            frontier = deque([(start_x, start_y)])
            visited[start_y][start_x] = True
            area = sum_x = sum_y = 0
            min_x = max_x = start_x
            min_y = max_y = start_y

            while frontier:
                x, y = frontier.popleft()
                area += 1
                sum_x += x
                sum_y += y
                min_x, max_x = min(min_x, x), max(max_x, x)
                min_y, max_y = min(min_y, y), max(max_y, y)

                for dx, dy in moves:
                    next_x, next_y = x + dx, y + dy
                    if (0 <= next_x < width and 0 <= next_y < height
                            and not visited[next_y][next_x]
                            and image[next_y][next_x] >= threshold):
                        frontier.append((next_x, next_y))
                        visited[next_y][next_x] = True

            regions.append((area, sum_x / area, sum_y / area,
                            min_x, min_y, max_x, max_y))
    return regions
```

</details>

Для изображения `H × W` построчный просмотр и обход занимают `O(H · W)` времени. Каждый принятый пиксель попадает в очередь один раз и проверяет четыре стороны. Для таблицы отметок и очереди нужно до `O(H · W)` памяти. Если подходят две области одинаковой площади, смотри, какое правило выбора задано. Например, можно брать первую в порядке просмотра.

<details>
<summary>Что получится у маски 10 / 01?</summary>

При соседстве по четырём сторонам будут две области площади 1. При соседстве по восьми направлениям получится область площади 2 с центром `(0,5; 0,5)`.

</details>
