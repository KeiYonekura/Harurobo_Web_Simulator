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

# Codex 開発指示 — WEB v15.4

- Unity版とは別のWEBシミュレーター。実機・ROS2・本番専用制御はユーザーが改めて要求しない限り追加しない。
- `README.md`、`src/manifest.json`、対象ファイルと呼び出し関係を読む。編集は `src/`、配布版は `python tools/build.py` で生成。`reference/original-v13.html` は変更禁止。
- v14自動作戦は `src/js/automation/` に分離。`navigation/pathfinder.js` はDOMに依存させず、戦略・運転・UIを分離する。旧IIFE内の結合順・上書き順は維持する。
- 敵の入力は状態変更イベント。味方の自動作戦に反映し、敵保持中の物体と仮保管サプライの二重取得・二重得点を避ける。手動モードの既存処理を壊さない。
- v14の自動走行は簡易モデル。実機精度・公式ルール適合・最適戦略を根拠なく主張しない。変更した機能と未検証項目を記載する。
- 作業終了時はビルド、`--check`、`tests/check_syntax.py`、`node tests/check_pathfinder.js`、可能なら `tests/check_browser.py` を実行。ソースと生成物を同じコミットに含める。勝手に公開・マージしない。

- 動画は `src/js/rendering/replay-canvas.js` と `video-export.js` で盤面をCanvasへ直接描画し、MediaRecorderで保存する。画面録画・実機通信・プロジェクトの録画状態埋め込みはしない。通常/拡大ビューの録画ボタンを同期し、制御中も利用可能にする。
- コンパクトUIは `src/js/ui/compact-layout.js` と `src/css/compact-ui.css` を優先し、既存のDOM ID・イベント・保存互換性を保持。`tests/check_reset.py` と `tests/check_video.py` も実行する。

- `automation/opponent/keyboard.js` と `trench-rules.js` は敵機体の抽象操作・トレンチ予約・退避を担当。サプライ接触は `automation/control/supply-contact.js`、ビューは `automation/presentation/auto-view.js`。1〜4押下→F押下→F解放→数字解放の状態遷移を維持し、重複入力で得点を増やさない。敵の非表示は機体設定を変更せず描画で扱う。
- 練習ルールとして、F解放で該当トレンチ予約を即時解除する。これは公式Rule 2.00の2.3.7と異なるので、公式準拠を主張しない。機体が禁止トレンチ内にいるときは退出を優先する。
- 自動運転では `autoTick` が `stepObjectsPhysics` を呼ぶ。手動ループと二重実行しない。サプライの取得対象に接触したら保持円の成立条件を確認し、他のサプライには簡易衝突・摩擦を適用する。

- v14.4では `html-storage.js` がプロジェクトHTML/JSONの共通保存・読込、`automation/replay/json.js` がリプレイJSONを担当。旧形式を維持し、異常ファイルを読込前に検査する。`tests/check_json.py` で実ファイルの往復を検証する。

- v14.5: 回転経路は `automation/navigation/approach.js`、実行は `automation/control/drive.js`、回転接触は `automation/control/supply-contact.js`。回転中の占有範囲検査と保持・排出位置を維持する。
- リプレイは位置・角度補間、Canvas直接描画、時間に応じた動線の増加を維持。旧JSON互換を壊さずMP4優先・WebMフォールバック。`tests/check_rotation_trace.py` と `tests/check_smooth_replay.py` も参照。

- v14.6: `pickupContact` / `pickupRadius` (`robot/hold.js`) を取得判定と経路計画で共有。余分な距離・最小取得範囲を追加しない。`frontLiftCredits` は自色キャンプ収納数−搭載回数。Kキーで敵キャンプ収納を明示的に入力し、搭載権不足なら拒否。既存保存の保持円を勝手に変更しない。

## v14.8 収納描画

`getStoredSlotOffset` は通常SVG・追従拡大・リプレイ動画の共通配置。drawRadiusは表示専用であり、物理半径・得点・搭載権を変更しない。収納球はかごの内縁を越えない。旧ログもかごの座標から描画する。

## v14.7 継続の優先要件
- `motionLimits` (`physics/motion-settings.js`) を使用。自動走行専用の上限を追加しない。加速度・制動力もInspector上限を超えない。
- `pickupContact` は完全収容（中心間距離＋物体半径≤保持円半径）。対象より小さい円は取得・経路生成不可。旧版の円同士の接触判定は廃止。
- 取得・排出時間は機体ごとの `pickupSec`/`releaseSec`（秒）。保存済み設定は保持。
- `moveObjectInside` / `carriedSweepFree` による壁通過防止を維持。衝突時にバスケットだけを別の場所に投影しない。
- タイマーの固定位置と常時表示のプロジェクト＋ボタンを維持。変更時は `check_layout_containment.py` と `check_motion_settings.py` を実行する。

## v14.9 得点・タイマーのライトテーマ
通常・図面拡大表示の得点とタイマーを白基調に統一。赤青の淡い背景・濃い文字、明るいタイマー操作ボタン、得点内訳を採用。変更は表示用HTML/CSSのみ。録画の映像デザイン、競技ロジック、保存形式、機体設定は変更しない。

## v14.10 メニュー・起動画面
「ファイル」に旧「記録・作戦」のボタンを統合。既存IDを維持する。起動画面は「シミュレーション開始」のみ表示し、スキップボタンの参照は削除済み。

## v14.11 自動制御ソース再編・UI
- `AUTOMATION.md` を先に確認。次の作戦決定は `automation/strategy/decision.js` の `autoPlanStrategy`、実行は `automation/control/drive.js` の `autoTick`。UIや記録ファイルに戦略を追加しない。
- ファイルは同一IIFEへの結合断片で、独立モジュールではない。`src/manifest.json` の順序を維持し、重複定義しない。
- 起動画面はビューポート全体。プロジェクト名称変更・削除は左上の `compactProjectMenu` のみ。＋とタブを残す。`check_menu_welcome.py` を実行する。

## v15
敵行動キューは `automation/opponent/schedule.js` と `automation/presentation/schedule-ui.js`。試合開始からの経過時間で順序実行し、停止・一時停止・重複・搭載権不足を扱う。設定はプロジェクト単位、進行状態は一時的。既存キー処理を共用し、キュー実行中のキー入力競合を防ぐ。`tests/check_enemy_schedule.py` を実行する。初期寸法線OFF、公式PDFリンク、操作ガイド・自動制御ガイドを維持する。

### v15.1
味方命令キューの変更は `src/js/automation/strategy/ally-schedule.js`、UIは `presentation/ally-schedule-ui.js`。命令指定を無視して別サプライに変更しない。速度・機構時間・完全収容判定・搭載権を維持し、到達不能は記録して待機/失敗扱い。`tests/check_ally_schedule.py` と従来の敵キュー・JSON・リセットを回帰確認する。得点記録は `replay/score-history.js`、Inspector配色は `src/css/inspector-light.css`。
味方命令の `holderId` は固定IDで保持し、明示指定時に別の保持円を利用してはならない。旧形式の空指定は自動選択。複数保持円を変更する際は `tests/check_ally_holders.py` も実行する。

## v15.3 優先要件
- `AUTOMATION.md` の両機体自動対戦を参照。対戦側のキュー、予定経路、目標を相手プランナーに渡さない。共有盤面の物理を各ステップで一度だけ更新する。
- 実走行対戦は公式2.3.5–8、2.6、2.7に基づく2D制限を維持する。旧簡易モードのF解放時即時解禁は別仕様。複数サプライ保持は許容。全条文適合を主張しない。
- 赤青の実走行動線とテレメトリを同等に扱う。リプレイ動線は再生時刻まで。`check_duel.py` と `check_inspector_contrast.py` を追加の回帰テストとする。

## v15.4
- 手動右回転はE（編集時R排出は維持）。機体単独の保存・読込は `src/js/project/robot-profile.js`。他機体・盤面・得点・既存ID・キュー・ログを保つ。機構IDは番号順に再利用。
- `rendering/objects.js` と `robot/front-holder-extensions.js` の機構表示は実線。選択枠と補助線を戻さない。旋回半径は任意の編集用表示。Canvasの機構色も統一する。


## v15.8 拡大図

赤・青の独立追従と表示設定は `rendering/coordinates.js`、`rendering/objects.js`、`ui/supply-numbers.js`、`ui/compact-layout.js` に実装。`detailLayout` / `detailCamera` をSVGとCanvasで共用し、表示のみを変更する。機体・盤面・自動制御の状態には書き込まない。テストは `python tests/check_dual_details.py`。
