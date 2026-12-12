# Обходы клеточной карты

[Читать на сайте с интерактивами](https://yaroslav-yarik.github.io/cpm-robotics-programming/algorithms/grid-traversal.html).

[Оглавление](../README.md) · Базовые алгоритмы

## Куда можно пройти по карте

На карте `S` — старт, `F` — финиш, точка — свободная клетка, решётка — стена. За ход переходим в соседнюю клетку вверх, вниз, влево или вправо. Старт и финиш тоже проходимы.

```text
..S
.##
..F
```

Сколько ходов от старта до финиша? На бумаге можно провести пальцем по одному коридору и сосчитать шесть шагов. А если проходов несколько, как узнать, какой короче? Начнём с действия, которое понадобится при любом маршруте. Научимся из одной клетки получать все возможные следующие ходы.

### Как найти соседей клетки

Клетку задаём парой `(row, col)`. Строки считаем сверху с нуля, столбцы — слева с нуля. Старт на карте находится в `(0, 2)`.

У хода вверх смещение `(-1, 0)`, то есть уменьшаем только номер строки. Для хода влево смещение `(0, -1)`. У старта после хода вверх получилась бы строка `−1`, а после хода вниз клетка `(1, 2)` со стеной. Справа тоже край карты. Значит, из `(0, 2)` доступен только левый сосед `(0, 1)`.

Функция `grid_neighbors` сначала проверяет номер строки, затем номер столбца в этой строке и только потом читает клетку. Если начать с проверки стены, можно обратиться по адресу за границами карты. В функциях обхода ниже координаты старта и финиша должны указывать на существующие свободные клетки.

**C++**

```cpp
#include <string>
#include <utility>
#include <vector>

using namespace std;

using Grid = vector<string>;
using Cell = pair<int, int>;

vector<Cell> grid_neighbors(const Grid& grid, Cell cell) {
    vector<Cell> neighbors;
    const Cell shifts[] = {{-1, 0}, {1, 0}, {0, -1}, {0, 1}};
    for (auto [row_offset, col_offset] : shifts) {
        auto [row, col] = cell;
        int next_row = row + row_offset, next_col = col + col_offset;
        if (next_row >= 0 && next_row < static_cast<int>(grid.size()) &&
            next_col >= 0 && next_col < static_cast<int>(grid[next_row].size()) && grid[next_row][next_col] != '#') {
            neighbors.emplace_back(next_row, next_col);
        }
    }
    return neighbors;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
def grid_neighbors(grid, row, col):
    for row_offset, col_offset in ((-1, 0), (1, 0), (0, -1), (0, 1)):
        next_row, next_col = row + row_offset, col + col_offset
        if 0 <= next_row < len(grid) and 0 <= next_col < len(grid[next_row]) and grid[next_row][next_col] != "#":
            yield next_row, next_col
```

</details>

## Поиск в ширину. Сколько ходов до финиша

Пометим старт числом 0. Любой его свободный сосед достижим за один ход. От этих соседей можно сделать второй ход к ещё не помеченным клеткам. Продолжим так, чтобы перед очередным шагом были уже найдены все клетки, до которых можно дойти быстрее. Такой обход называют **поиском в ширину**, или BFS.

```text
2 1 0    ← старт
3 # #
4 5 6    ← финиш
```

Например, клетка с отметкой 3 впервые появилась после обработки клетки с отметкой 2. За два хода до неё добраться было бы нельзя, иначе она уже появилась бы в одном из предыдущих слоёв. Первое число на каждой клетке и есть длина кратчайшего пути.

![Верхний ряд расстояний 2, 1, 0. Средний ряд 3 и две стены. Нижний ряд 4, 5, 6.](../assets/algorithms/grid-traversal.svg)

<!-- interactive -->

В опыте открывай слои по очереди. Потом поставь стену в среднем ряду слева и снова запусти волну. Куда теперь можно добраться из старта?

### Как очередь хранит порядок слоёв

**Очередь** работает так же, как очередь у двери. Кто встал раньше, тот и выйдет первым. Берём клетку с начала, смотрим на её соседей и добавляем в конец ещё не отмеченных. Пока на очереди остались клетки текущего слоя, они стоят перед клетками следующего.

Как только ставим нового соседа в очередь, записываем в `distance` его расстояние, равное `steps + 1`. Если ждать до извлечения клетки, два соседа могут добавить её дважды. В C++ отметка `-1` означает, что клетку ещё не нашли. В Python это означает, что её координат ещё нет в словаре.

Функция вернёт записанное расстояние, когда извлечёт финиш. Для карты выше это 6. При совпадении старта и финиша вернётся 0. Если очередь опустела, а финиша не было, функция вернёт `-1`. Чтобы получить ещё и маршрут, запоминай, из какой клетки пришли к каждому новому соседу.

В Python для очереди берём `deque`. Удаление первого элемента обычного списка через `pop(0)` потребовало бы сдвигать его оставшиеся элементы.

**C++**

```cpp
#include <queue>

using namespace std;

int grid_bfs(const Grid& grid, Cell start, Cell goal) {
    vector<vector<int>> distance;
    for (const auto& row : grid) distance.emplace_back(row.size(), -1);
    queue<Cell> frontier;
    frontier.push(start);
    distance[start.first][start.second] = 0;
    while (!frontier.empty()) {
        auto cell = frontier.front();
        frontier.pop();
        int steps = distance[cell.first][cell.second];
        if (cell == goal) return steps;
        for (auto [row, col] : grid_neighbors(grid, cell)) {
            if (distance[row][col] == -1) {
                distance[row][col] = steps + 1;
                frontier.emplace(row, col);
            }
        }
    }
    return -1;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
from collections import deque


def grid_bfs(grid, start, goal):
    frontier = deque([start])
    distance = {start: 0}
    while frontier:
        cell = frontier.popleft()
        if cell == goal:
            return distance[cell]
        row, col = cell
        for next_cell in grid_neighbors(grid, row, col):
            if next_cell not in distance:
                distance[next_cell] = distance[cell] + 1
                frontier.append(next_cell)
    return -1
```

</details>

## Поиск в глубину. Сколько клеток достижимо

Если нужен только размер области, порядок посещения клеток можно поменять. Будем каждый раз брать последнюю добавленную клетку. Для этого подходит **стек**. Представь стопку листов: первым снимают лист, который положили сверху последним.

Такой обход называют **поиском в глубину**, или DFS. Он может сначала пройти по одному коридору до конца и только потом взяться за другой. Поэтому сохранённый маршрут иногда будет длиннее кратчайшего. Для подсчёта клеток это нормально. Нужна только гарантия, что мы пройдём каждую достижимую клетку ровно один раз.

Здесь вместо расстояния запоминаем только, добавляли ли мы клетку. В C++ это таблица `visited`, в Python — множество координат. Ставим отметку при добавлении, как в поиске в ширину. Если стек опустел, то у всех найденных клеток уже проверили соседей. На исходной карте достижимы семь клеток с учётом старта и финиша.

Вместо явного стека можно было бы написать рекурсивную функцию. При длинном коридоре у неё образуется цепочка вызовов на всю длину прохода. Стек в коде содержит ожидающие клетки в обычном контейнере и позволяет обойтись без такой цепочки.

**C++**

```cpp
using namespace std;

int grid_dfs_size(const Grid& grid, Cell start) {
    vector<vector<bool>> visited;
    for (const auto& row : grid) visited.emplace_back(row.size(), false);
    vector<Cell> stack{start};
    visited[start.first][start.second] = true;
    int count = 0;
    while (!stack.empty()) {
        auto cell = stack.back();
        stack.pop_back();
        ++count;
        for (auto [row, col] : grid_neighbors(grid, cell)) {
            if (!visited[row][col]) {
                visited[row][col] = true;
                stack.emplace_back(row, col);
            }
        }
    }
    return count;
}
```

<details>
<summary>Тот же алгоритм на Python</summary>

```python
def grid_dfs_size(grid, start):
    stack = [start]
    visited = {start}
    while stack:
        row, col = stack.pop()
        for next_cell in grid_neighbors(grid, row, col):
            if next_cell not in visited:
                visited.add(next_cell)
                stack.append(next_cell)
    return len(visited)
```

</details>

### Сколько работы в обоих обходах

У каждой обработанной клетки проверяем до четырёх соседей. Если в карте `h` строк и `w` столбцов, время и память в худшем случае составляют `O(hw)`. Для словарей и множеств Python здесь берём среднюю стоимость обращения.

Сколько клеток останется достижимо, если закрыть левую клетку среднего ряда, как в опыте? Что вернут BFS и DFS?

<details>
<summary>Проверить ответ</summary>

Из старта можно пройти только по трём клеткам верхнего ряда. Поиск в ширину вернёт `-1`, потому что пути к финишу нет. Поиск в глубину вернёт 3 — размер доступной области.

</details>

---

[← Частоты](frequencies.md) · [→ Рекурсия и динамическое программирование](recursion-and-dp.md)
