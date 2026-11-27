# Обходы клеточной карты

[Читать на сайте с интерактивами](https://yaroslav-yarik.github.io/cpm-robotics-programming/algorithms/grid-traversal.html).

[Оглавление](../README.md) · Базовые алгоритмы

## Как устроена карта

На карте `S` — старт, `F` — финиш, точка — свободная клетка, решётка — стена. Старт и финиш тоже проходимы. За один ход можно перейти вверх, вниз, влево или вправо. Диагональные переходы запрещены.

```text
..S
.##
..F
```

С этой картой можно задать два разных вопроса. Сколько ходов займёт кратчайший путь от `S` до `F`? И сколько всего клеток достижимо из `S`? В обоих решениях сначала пригодится одна и та же функция поиска соседей.

### Как найти соседей клетки

К номеру строки и столбца прибавляем по очереди четыре пары смещений. Для каждой новой позиции сначала проверяем границы, затем смотрим, свободна ли клетка. Так мы не обратимся за пределы карты. Функции обхода ниже предполагают, что старт и финиш заданы координатами существующих свободных клеток.

**C++**

```cpp
#include <string>
#include <utility>
#include <vector>

using std::pair;
using std::string;
using std::vector;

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

Представь, что мы подписываем клетки слоями. На старте пишем 0, на всех его свободных соседях — 1, на их ещё не подписанных соседях — 2. Первое число, которое получит клетка, равно длине кратчайшего пути до неё. К началу обработки следующего слоя уже найдены все клетки, до которых можно добраться за меньшее число ходов.

```text
2 1 0    ← старт
3 # #
4 5 6    ← финиш
```

![Верхний ряд расстояний 2, 1, 0. Средний ряд 3 и две стены. Нижний ряд 4, 5, 6.](../assets/algorithms/grid-traversal.svg)

<!-- interactive -->

Очередь хранится в памяти. Когда клетка извлечена, её координаты нужны процессору для вычисления адресов соседей в таблице расстояний. Клетки одной строки таблицы C++ лежат подряд. У `vector<vector<int>>` каждая строка владеет своим участком памяти, поэтому переход на другую строку требует найти и её начало.

В коде порядок слоёв поддерживает **очередь**. Клетки добавляются в конец, а обрабатываются с начала. При первом добавлении соседа сразу записываем расстояние до него. Тогда даже клетка, к которой ведут два пути одинаковой длины, попадёт в очередь лишь раз.

Функция `grid_bfs` использует `grid_neighbors` из блока выше. Когда функция извлечёт финиш из очереди, она вернёт длину пути. Вызов `grid_bfs(grid, {0, 2}, {2, 2})` в C++ для карты выше вернёт 6. Если старт совпадает с финишем, ответ равен 0. Если очередь опустела раньше, пути нет и функция вернёт `−1`. Для восстановления самого маршрута при добавлении клетки можно запомнить, из какой клетки мы пришли.

В Python очередь реализована с помощью `deque`. Удаление первого элемента обычного списка через `pop(0)` потребовало бы каждый раз сдвигать остальные элементы.

**C++**

```cpp
#include <queue>

using std::queue;
using std::vector;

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

Теперь нужен только размер достижимой области. Можно идти в любую ещё не посещённую клетку, поэтому вместо очереди подойдёт **стек**. Из стека первой извлекают клетку, добавленную последней. Это обход в глубину. Явный стек позволяет обойти длинный коридор без цепочки рекурсивных вызовов.

Функция `grid_dfs_size` тоже использует `grid_neighbors`. При добавлении клетки помечаем её как посещённую. Когда стек опустеет, каждая достижимая клетка будет учтена ровно один раз. В примере таких клеток семь, включая старт и финиш. Если запоминать предков при первом посещении, полученный путь может оказаться длиннее кратчайшего.

Оба обхода проверяют не более четырёх соседей каждой обработанной клетки. Для прямоугольной карты высоты `h` и ширины `w` время и память составляют `O(hw)`. Для словарей и множеств Python здесь учтена средняя стоимость обращения.

**C++**

```cpp
using std::vector;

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

---

[← Частоты](frequencies.md) · [→ Рекурсия и динамическое программирование](recursion-and-dp.md)
