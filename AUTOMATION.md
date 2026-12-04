## v15.7 更新内容

- 保持円・排出円・フロント保持円は常時表示（主画面・拡大画面・リプレイ・動画）。「表示 → 機体の補助円（旋回半径）」は旋回半径のみを切り替え、起動時OFF。物理判定は変更しない。

## v15.6 更新内容（旧仕様）

- 機体の補助円は起動時OFF。「表示 → 機体の補助円」で切替可能。物理判定・機体設定は変更しない。
- Inspector・自動作戦の折りたたみ見出しを白背景・黒文字・囲みなしに整理。Inspectorのタブ選択は黒の下線で示す。入力欄・チーム色・状態色・上部ツールバーの枠は維持。

## v15.5 更新内容

- Inspectorと自動作戦の詳細は初期折りたたみ。得点UIはデスクトップで右へ52px。メニュー枠を統一。
- 表示 → 機体の補助円で機構ガイド・旋回円を表示切替（物理不変）。
- 味方・敵の実走行キューにサプライ接触「許可（既定）／回避」。回避時は自由サプライを障害物とし、接触時に停止・再探索。簡易敵モードでは対象外。
- `strategy/recovery.js` に各機体の停滞検知・失敗目標の一時除外・退避を分離。取得後の姿勢の安全性を確認し、作戦候補を移動時間で比較。指定キューの対象は変更しない。
- 両機体モードで敵キューが空なら自律作戦を実行。両機体の走行情報に行動・待機理由を表示。
- 未取得フロントを優先し、搬送までの概算時間・搭載権・収納先を考慮。回転と移動を分ける場合も、後続の経路が存在する姿勢を選択。
- 回避設定は自動走行による意図的な押し出しを禁止するもの。取得対象を保持円で取得することは許可し、外部から転がってくる球との接触や、全機体構成での走行成功までは保証しない。

# 自動制御の編集ガイド（v15.4）

自動制御を改良するときは、まず `src/js/automation/strategy/decision.js` を読む。機体の動かし方だけを変更するときは `control/drive.js`、経路の計算だけなら `navigation/` を編集する。UI・リプレイ・保存形式の変更は通常不要。

## 両機体自動対戦（v15.3）

- `core/duel.js`：独立した2つの制御コンテキスト（autoState・キュー・実行状態）を交互に進める。共有するのは物理盤面・試合時計。相手の将来のキュー・予定経路をプランナーから参照しないこと。
- `opponent/duel-rules.js`：対戦開始条件、キャンプ位置、保持フロントの領域、収納可能位置、公式2.3.7の制限。
- `opponent/trench-rules.js`、`navigation/world.js`：相手の実際の搭載・位置に基づく進入制限と障害物。
- `strategy/ally-schedule.js`：両機体で共通の命令実行ロジックを使用。`opponent/schedule.js` は敵キュー定義と簡易モードを管理。
- `presentation/duel-ui.js`：敵機体選択、両チームの走行情報。`presentation/route-overlay.js` と `replay/record.js`：実績動線と試合記録。リプレイは両チームの実績だけを時間順に表示。
- `tests/check_duel.py` を実行して両機体のキュー、進入制限、得点、動線、保存・停止を回帰検証する。

## 1. 自動運転の流れ

```text
core/start-run.js : autoStart()
    ↓
core/session.js : autoPlanNext() / autoRoutePlan()
    ↓
strategy/decision.js : autoPlanStrategy(r)
    ├─ opponent/trench-rules.js : autoEscapePlan(r)
    └─ navigation/approach.js : autoApproach(...)
        ├─ navigation/world.js : autoWorld(...)
        └─ navigation/pathfinder.js : AutoPath.find(...)
    ↓
core/session.js : autoSetPlan(task)
    ↓
control/drive.js : autoTick(dt) ← physics/drive-loop.js（毎フレーム）
    ├─ physics/motion-settings.js : motionLimits / nextAxisSpeed
    ├─ control/supply-contact.js : 接触判定・押し出し
    ├─ control/replan.js : 減速・再計画
    ├─ control/mechanism-actions.js : autoApplyTask(r, task)
    └─ replay/record.js : 状態・動線を記録
    ↓
次の作戦決定へ
```

敵操作の入力は `opponent/keyboard.js` または `opponent/schedule.js` で処理し、`opponent/state-sync.js` が盤面と再計画を更新する。

## 2. ファイル一覧

以下のパスは `src/js/automation/` からの相対パス。

| ファイル | 責務・主な関数 |
|---|---|
| `strategy/decision.js` | **作戦の中心**。`autoPlanStrategy`、`autoHZ`。キャンプ収納・フロント選択・取得・設置・補給・退避の優先順位 |
| `navigation/pathfinder.js` | 純粋なA*探索、直線通過判定 `AutoPath.find/free` |
| `navigation/world.js` | `autoFoot`、`autoWorld`、`autoPreferSupplyPath`。機体外形・保持物・木枠・トレンチ・サプライ回避 |
| `navigation/approach.js` | `autoApproachFixed`、`autoApproach`、`autoTurnFoot`、`autoPathTime`、`autoAlignForFront`。保持・排出円の接近姿勢、回転経路、時間評価 |
| `control/drive.js` | `autoTick`。移動・回転、加減速、機構待ち時間、到着、次の行動 |
| `control/replan.js` | `autoRequestReplan`、`autoBrakeReplanTick`。状況変化時に減速して経路を再生成 |
| `control/mechanism-actions.js` | `autoApplyTask`。サプライ取得・収納、フロント搭載・設置の成立判定と状態更新 |
| `control/supply-contact.js` | `autoChassisContact`、`autoSupplyContact`。機体とサプライの接触・押し出し |
| `opponent/trench-rules.js` | `enemyKeys`、`autoBandLocked`、`autoEscapePlan`。侵入禁止・退出優先と状態表示 |
| `opponent/keyboard.js` | K・数字・F・Esc等のキー操作と敵行動 |
| `opponent/state-sync.js` | 敵状況・ロボット選択肢の同期、`autoEnemyChanged` |
| `opponent/legacy-input.js` | 旧入力フォーム用処理。現行UIでは使用しない |
| `core/state.js` | `autoState`、機体取得、サプライ利用可否などの共通状態・補助関数 |
| `core/session-state.js` | カウントダウン・リプレイ状態、状態メッセージ・行動ログ |
| `core/session.js` | 計画の確定、次の作戦、指定座標経路、停止、プレビュー |
| `core/start-run.js` | 自動走行開始・初期状態・タイマー開始 |
| `core/integration.js` | 手動モード、リセット、プロジェクト、スナップショットとの接続 |
| `replay/record.js` | `autoRecord`。約30fpsの状態・得点・動線記録 |
| `replay/playback.js` | リプレイ再生・シーク・現在への復帰 |
| `replay/json.js` | 試合ログJSONの保存・検証・読込 |
| `presentation/panel.js` | 自動作戦パネルと操作イベント |
| `presentation/panel-drag.js` | パネルの移動 |
| `presentation/auto-view.js` | 自動走行用表示範囲と復元 |
| `presentation/route-overlay.js` | 予定経路と動線のSVG描画 |
| `presentation/countdown-audio.js` | カウント効果音 |
| `presentation/welcome.js` | 起動画面、桜アニメーション |

## 3. 関連する共通処理（自動制御フォルダ外）

| `src/js/` からのパス | 変更対象 |
|---|---|
| `physics/motion-settings.js` | Inspectorの最高速度・加速度・制動力・回転速度、摩擦・質量、機構時間、保持物と壁の判定 |
| `physics/object-physics.js` | サプライやバスケットの物理演算 |
| `robot/hold.js` | `pickupContact`、`pickupRadius`：完全収容判定 |
| `robot/front.js` | フロント搭載・進入条件など |
| `game/score.js` | 得点・ポゼッション判定 |
| `rendering/replay-canvas.js` | 補間再生と動線描画 |
| `rendering/video-export.js` | 動画生成・保存 |

速度上限・保持判定などは手動と自動の共有処理を優先し、自動用に勝手な上限や判定余裕を設けない。

## 4. Codexへの依頼例

```text
AGENTS.md と AUTOMATION.md を読んでください。
自動作戦のサプライ・フロント選択の優先順位を改善したいです。
src/js/automation/strategy/decision.js を中心に修正し、必要な場合のみ
navigation/ の時間評価・経路探索を変更してください。
Inspectorの設定、完全収容判定、搭載権、トレンチ退出優先、保存互換性を維持。
ビルドして構文・A*・ブラウザの自動作戦テストを実行し、結果を報告してください。
```

## 5. ビルドと検証

```sh
python tools/build.py
python tools/build.py --check
python tests/check_syntax.py
node tests/check_pathfinder.js
python tests/check_browser.py
python tests/check_reset.py
python tests/check_json.py
```

Windowsでは `build.bat` でもビルドできる。ブラウザテストにはPython PlaywrightとChromiumが必要。生成した `docs/index.html` を開く。`src/manifest.json` は結合順を定義する。ファイルは同一IIFE内で共有されるソース断片であり、独立したES Modulesではない。変更前後の関数呼び出し順・上書き順を保つ。新しい断片を追加するときはmanifestにも登録する。出力HTMLを直接編集せず、分割ソースを正本にする。

## v15 敵行動スケジュール

- `opponent/schedule.js`: 入力定義の検査・整列、プロジェクトごとの保存、試合時間に同期する実行キュー。`enemyScheduleBegin()` → `enemyScheduleTick()`（`autoTick` 内）→ `enemyScheduleEnd()`。既存の `autoKeyHold/Place/Camp/Deposit` を共有し、搭載権・物体状態の二重処理を避ける。
- `presentation/schedule-ui.js`: 折りたたみ編集・進行状態、追加削除、開始秒・所要時間・フロント番号の編集。
- `projectsStore.projects[].enemySchedule` に `{enabled, rows}` を保存する。進行状態は一時的。`switchToProject` でロードする。
- `tests/check_enemy_schedule.py` を実行し、既存のキーボード操作、保存互換、試合時計と進入制限を確認する。

## v15.1 味方命令キューと得点履歴
- `strategy/ally-schedule.js`: `allyPlan` が自動作戦に代わって命令を選択し、`allyCommandPlan` が既存の `autoApproach` / `autoAlignForFront` / `AutoPath.find` で経路を生成。`allyTaskCompleted` は機構の正常完了時だけ次段階へ進める。退避優先、指定外の作戦なし。敵変化時も同一命令を再計画。時間は予定枠であり実際の物理走行が優先。
- `presentation/ally-schedule-ui.js`: 味方キューの編集・状態表示・ロック。定義は `projectsStore.projects[].allySchedule`。
- `replay/score-history.js`: 得点差分の集約、グラフ、CSV、リプレイからの復元。`updateScoreboard` と `autoRecord` から記録する。
- `../ui/supply-numbers.js`: サプライ番号表示フラグ。SVGとリプレイCanvasから参照する。
- 味方キューの `rows[].holderId` はサプライ保持円の固定ID。空文字は自動選択。`allyCommandPlan` は選択IDで保持円候補を限定し、既存の `autoApplyTask` に `slot` を渡す。取得と収納で同じ条件を適用し、指定のない円への代替を行わない。`allyScheduleValidate` で未登録のIDを拒否。UIは `ally-schedule-ui.js`、テストは `check_ally_holders.py`。

## v15.4 機体設定の交換
「ファイル」から `project/robot-profile.js` の機体単独JSONを保存・読込できる。機体の設計・物理・機構設定を移し、命令キューや盤面を維持する。保持円IDは反映先の番号順に再利用するため、機構数の変化後はキューの指定を確認する。手動走行の右回転はE。描画の補助線削除は自動制御の判定に影響しない。


## v15.8 拡大図

赤・青の独立追従と表示設定は `rendering/coordinates.js`、`rendering/objects.js`、`ui/supply-numbers.js`、`ui/compact-layout.js` に実装。`detailLayout` / `detailCamera` をSVGとCanvasで共用し、表示のみを変更する。機体・盤面・自動制御の状態には書き込まない。テストは `python tests/check_dual_details.py`。
