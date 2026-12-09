# ボイスフラッシュ（Voice Flash）

画面にフラッシュ表示されるお題に対して、**「声で叫んで即答する」** 新感覚の脳トレ＆パーティーWebアプリです。

## 主な機能
- **Web Speech API（`ja-JP` / `interimResults: true`）** による低遅延・途中認識での即答判定
- **Web Audio API** によるリアルタイム声量ゲージ（dB表示）＆発話連動フレーム発光・効果音シンセ
- **モードA：フラッシュ暗算（シャウト暗算）**（入門 / 初級 / 中級 / 上級）
- **モードB：都道府県ボイスフラッシュ**（0.0秒シルエット → 1.5秒名産アイコン → 3.0秒ヒントの段階開放＋ご当地豆知識・方言ポップアップ）
- **小学生向けオクタリシス強化機能**
  - 都道府県スタンプずかん＆ベストスコア・称号レベル保存（`localStorage`）
  - 声量シャウトボーナス（ナイスボイス / メガシャウト）＆ 3コンボ以上のFEVERタイム・紙吹雪演出
  - ふりがな（ルビ）ON/OFF切替
  - マイク非対応環境向けの代替テキスト＆クイック選択入力

## 技術スタック
- React 19 + TypeScript + Vite 6 + Tailwind CSS v4
- Web Speech API / Web Audio API

## 起動方法
```bash
npm install
npm run dev
```
ブラウザ（Google Chrome / Microsoft Edge 推奨）で `http://localhost:5173/` を開いてください。
