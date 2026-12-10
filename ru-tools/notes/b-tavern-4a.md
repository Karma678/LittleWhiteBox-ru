# b-tavern-4a — phone-OS apps (bank, messages, shop, tasks, wallet, pet)

Report covered 50 files under `modules/tavern/app-src/components/phone-os/`,
468 unit occurrences = 431 unique ids. All 431 are translated; **0 ids were left empty**.
Before the concurrent merge described below, every filled value was run through
`l10n.validate()` against every occurrence in the 50 files: 0 problems
(427 ids were still Chinese in the sources, 4 had already been applied earlier).
`python ru-tools/l10n.py check` reports **0 problems**.

## Event during the work: merge + apply were run by another agent

While I was on my last wording pass, another agent ran `merge` and then `apply`.
The filled `ru-tools/inbox/b-tavern-4a.json` was moved into
`ru-tools/ru/b-tavern-4a.json` (424 entries) and the translations were applied to the
source files, so the inbox skeleton disappeared. I did **not** run `merge`/`apply`/`extract`.
I reconstructed `ru-tools/inbox/b-tavern-4a.json` from the merged catalog (plus the 7 ids that
other batches already owned), so the skeleton exists again and its values are identical to
the catalog; a later `merge` will simply report "nothing new". Because the strings are already
applied, later catalog edits will no longer reach the source files.

## Left untranslated

None. Every unit in this batch is user-visible interface text.

Seven ids in my report are shared with other batches and were already in the catalog, so merge
kept the existing value instead of mine:

| id | Chinese | Catalog value | Note |
|---|---|---|---|
| 9933 | 状态 | Состояния | see conflict 2 below |
| 5084 | 地点 | Место | same as my variant |
| 12608 | 进展 | Прогресс | same as my variant |
| 2967 | 任务 | Задача | see conflict 1 below |
| 13065 | 银行 | Банк | same as my variant |
| 4800 | 商店 | Магазин | same as my variant |
| 8913 | 档案 | Профиль | same as my variant |

## Terminology chosen (no glossary entry)

- Currency: `小白币` → «小白-монет» as the invariable unit after numbers, «小白-монеты» in
  running text; plain `币` in the bank/wallet UI → «монет». Amounts of the card games are
  multiples of 10, so the genitive plural is always correct there; arbitrary amounts
  (wallet, rewards) use the same invariable label to avoid numeral agreement.
- Counts with arbitrary numbers get a label form instead of "N + noun":
  «Непрочитанных: N», «Записей: N», «Ходов: N», «Предметов: N», «Операций: N»,
  «Использований: N», «Заказов: N», «Уровней: N».
- Bank: `金库` → «Хранилище», `牌局` → «Игры», `记录` → «Журнал», `牌桌` → «Стол»;
  `定期存单` → «Срочный вклад», `理财份额` → «Инвестиции», `到期领取`/`提前支取` →
  «По сроку»/«Досрочно», `罚息` → «Штраф», `波动` → «Волатильность», `回报` → «Доходность».
- Games: `骰局吹牛` → «Блеф на костях», `翻倍或收手` → «Удвой или забери»,
  `风险阶梯` → «Лестница риска», `庄家` → «Дилер», `叫注` → «ставка/торги»,
  `点数` → «Грань», `1 点为百搭` → «1 — джокер», `金币` (cards in the push deck) →
  «золотые карты», `枚` (dice) → «шт.».
- Tasks: `委托` → «Заказ», `委托板` → «Доска заказов», `托管报酬` → «Награда в эскроу»,
  `执行人` → «Исполнитель», `应征者` → «Кандидаты», `报酬` → «Награда».
- Shop: `货架` → «Витрина», `背包` → «Рюкзак», `道具` → «Предмет», `生效中` → «Активно».
- Messages/wallet: `信息` → «Сообщения», `流水` → «Операции», `可用余额` → «Доступно».
- Pet: `窝` → «Логово», `暗室` → «Тёмная комната», `实验体编号` → «Номер образца»,
  `住户` → «Жилец», `分身模型` → «Модель двойника». The pet has no known gender, so
  impersonal wording or neuter «оно» is used («Оно думает, что ответить», «Пока ничего
  не принесено»). `小白币` inside the leave-dialog explanation stays in nominative plural.
- Ellipsis: the Chinese `……` is rendered as a single «…».

## Points for the lead (applied state cannot be changed from this batch)

1. **id 2967 `任务`** — the catalog value from `b-ebook` is singular «Задача», and it was applied
   as the `<h2>` of the Tasks app in `TavernTasksApp.vue`. My variant was plural «Задачи»,
   which reads better as an app title; needs an override if preferred.
2. **id 9933 `状态`** — `b-summary-1` has plural «Состояния»; it was applied to
   `<dt>Состояния</dt>` in `TavernBankVault.vue`, where singular «Состояние» is
   grammatically correct. I adopted the catalog value in the skeleton for consistency.
3. Wording that would read slightly better than what merge captured (the strings are already
   applied, and I may not edit source files): `9919` «Осталось в колоде» (now «В колоде»),
   `2524` «Шанс бомбы» (now «Взрыв на следующей»), `2099` «Картинку пока не удаётся
   создать» (now «Картинка пока не может быть создана»), `11247` «Забрать · …»
   (now «Забрать и уйти · …»), `2042` «Ожидание кошелька» (now «Ждём кошелёк»).
4. Two source comments/values that are not units were left alone: `UNKNOWN RESIDENT`,
   `NEST / GLOBAL` (already English in the template).
