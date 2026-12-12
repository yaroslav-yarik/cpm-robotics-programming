# Поиск областей на изображении

[Читать на сайте с интерактивами](https://yaroslav-yarik.github.io/cpm-robotics-programming/robotics/vision.html).

[Оглавление](../README.md) · Прикладные алгоритмы

Камера передаёт прямоугольную таблицу яркостей от `0` до `255`. Для поиска светлых меток сравним каждую яркость с порогом `T`. Пиксель с яркостью `≥ T` получает единицу, остальные получают ноль. Получилась **пороговая маска**. В ней ищем группы единиц, до которых можно дойти по соседним пикселям.

## Соседство и обход

При соседстве по четырём сторонам можно идти вверх, вниз, влево и вправо. При соседстве по восьми направлениям разрешены ещё четыре диагонали. Две единицы, соприкасающиеся углами, образуют одну область по восьми направлениям и две по четырём. Выбор зависит от определения в задаче.

Будем использовать четыре направления. Просматриваем маску построчно. Увидели ещё не посещённую единицу — начинаем обход в ширину, `BFS`. Добавляем в очередь допустимые соседние единицы и сразу отмечаем их посещёнными. Когда очередь опустела, вся текущая область обработана. Каждая добавленная единица достижима из стартовой, потому что добавление проходит только через её соседей. Если бы какая-то достижимая единица осталась снаружи, на пути к ней был бы первый пропущенный пиксель. Его предыдущий сосед уже был обработан и добавил бы его в очередь.

## Площадь, центр и рамка

Обозначим столбец пикселя через `x`, строку через `y`. Нумерация с нуля, начало координат в верхнем левом углу. Координаты центра пикселя совпадают с его индексами в выбранной системе.

- Площадь `A` — число единиц в области.
- Центр области — среднее координат её пикселей: `(sum_x / A, sum_y / A)`. Для вогнутой области центр может попасть на фон.
- Рамка — прямоугольник от `(min_x, min_y)` до `(max_x, max_y)` включительно. Его ширина равна `max_x − min_x + 1`, высота равна `max_y − min_y + 1`.

При пороге `180` в таблице ниже четыре светлых пикселя. Из них три образуют угловую метку, а четвёртый находится отдельно.

| y / x | 0 | 1 | 2 | 3 |
|---|---:|---:|---:|---:|
| 0 | 10 | 210 | 200 | 25 |
| 1 | 35 | 190 | 85 | 20 |
| 2 | 15 | 30 | 95 | 220 |

Первая область содержит `(1, 0)`, `(2, 0)` и `(1, 1)`. Площадь равна `3`, центр — `(4/3, 1/3)`. Рамка от `(1, 0)` до `(2, 1)` имеет площадь `4`, поскольку включает фоновый пиксель `(2, 1)`. Вторая область состоит из одного пикселя `(3, 2)`, чей центр и обе границы рамки совпадают.

<!-- interactive -->

## Реализация

В коде порог проверяется прямо при обходе. Отдельная таблица хранит отметки посещённых пикселей. Очередь хранит пары `(x, y)`, к яркости обращаемся как `image[y][x]`. Для C++ размеры помещаются в `int`, а площадь и суммы координат — в `long long`. Все строки имеют одинаковую длину.

**C++17**

```cpp
#include <algorithm>
#include <array>
#include <queue>
#include <utility>
#include <vector>

using std::array;
using std::max;
using std::min;
using std::pair;
using std::queue;
using std::vector;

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

Для таблицы `H × W` время равно `O(H · W)`, потому что каждый пиксель проверяется в основном цикле, а у каждого принятого пикселя проверяется четыре соседа. Таблица посещений и очередь требуют до `O(H · W)` памяти. Пустая таблица и полностью фоновая маска дают пустой список. Если нужно вывести одну область, заранее определи правило для равной площади. Например, можно выбрать первую область построчного просмотра. Слишком высокий порог может разорвать одну метку на части, а низкий — объединить метки через светлый фон.
