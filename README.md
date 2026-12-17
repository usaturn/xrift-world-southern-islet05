# 南の小島（XRift ワールド）

青空と真っ白な雲の下、波が寄せては返す小さな南の島の XRift ワールドです。

## 概要

南の国の小さい島を、写真素材ではなくシェーダーと手続き生成で作りました。島の形を一つの高さ関数で決め、地形・波打ち際・濡れた砂・小物の散布をそこから連動させています。

- **空と雲**: グラデーションの空に、ノイズで膨らませた真っ白な雲がゆっくり漂う
- **波と砂浜**: Gerstner 波が打ち寄せては返し、波が届いた砂は黒く濡れてつやが出る。引いた後は薄い泡の膜が残る
- **砂浜の小物**: 曲がった幹と風に揺れる葉のヤシ、横歩きする蟹、漂着帯の貝殻、拾えるガラス瓶と大きな貝、流木と岩
- **歩行**: 砂浜を一周でき、浅瀬まで入れます。案内板に触れると丘の上の見晴らしへ移動します

## 評価記録

- **目的**: AI モデルの評価
- **プロンプト**: 「https://github.com/usaturn/xrift-world-southern-islet05 下記要件で XRift のワールドとして南の国の小さい島を作成してください。- 全てリアルな表現を目指す - 真っ白な雲が浮かぶ青空 - 濡れたところは黒くなる砂浜 - 砂浜にありそうなオブジェクト（リアルなヤシの木、蟹、貝殻やガラス瓶など） - 打ち寄せては返す波 - 動く要素があるオブジェクトは自然に動かす - 出来る限り緻密な表現をする - 十分に時間をかけて、しっかりとした計画をたてる - こちらから指示はしないので commit、push は自由に実行する - 途中で止めずに完成させて開発サーバを起動する」
- **作業内容**: XRift 公式テンプレートを基に、シェーダーと手続き生成で南の小島を実装した。島の高さ関数で地形・海岸線・小物の散布を一元化し、波の位相を地形・海・泡で共有して、濡れると黒くなる砂浜と打ち寄せては返す波を連動させた。ヤシ、蟹、貝殻、ガラス瓶、流木、岩、浜草、漂う雲を配置し、貝殻と瓶は拾えるように、案内板は丘の見晴らしへの移動に使えるようにした。ヘッドレスブラウザで実描画を確認しながら調整し、`./scripts/verify.sh`（型チェック・ビルド・`xrift check`）を通してから PR を作成した
- **成果物**: 本リポジトリのワールド本体（`src/` 配下）、[PR #6](https://github.com/usaturn/xrift-world-southern-islet05/pull/6)、XRift ワールド「AI Slop 南の小島 muse-wonder-1.0」
- **作業時間と内訳**: 約65分（ワールド作成本体）。計画と基盤づくり約10分、実装約20分、描画確認と原因切り分け約25分、仕上げ・検証・push・PR約10分
- **コーディングエージェント名**: Muse Code
- **AI モデル名**: muse-wonder-1.0
- **利用枠消費量**: Muse Code High Usage subscription プラン週間利用枠 26%

## 技術

- **React Three Fiber / Three.js**: シェーダー（空・海・濡れ砂）、手続きジオメトリ（地形・ヤシ・蟹・貝殻・瓶）
- **Rapier物理エンジン**: 地形の衝突判定
- **Module Federation**: XRiftプラットフォームでの動的読み込み対応（`three/addons` を shared 依存として利用可能）
- **TypeScript**: 型安全な開発環境

## 使い方

### 1. XRift CLIをインストール

```bash
npm install -g @xrift/cli
```

### 2. XRiftにログイン

```bash
xrift login
```

### 3. 新しいワールドプロジェクトを作成

```bash
xrift create world my-world
```

### 4. 開発サーバーを起動

```bash
cd my-world
npm install
npm run dev
```

ブラウザで http://localhost:5173 を開くと、一人称視点でワールドを確認できます。

| 操作 | キー |
|------|------|
| 視点操作 | 画面クリックでマウスロック → マウス移動 |
| 移動 | W / A / S / D |
| 上昇 / 下降 | E・Space / Q |
| インタラクト | 照準を合わせてクリック |
| マウスロック解除 | ESC |

### 5. ビルド

```bash
npm run build
```

## 開発コマンド

```bash
# 開発サーバー起動（ホットリロード有効）
npm run dev

# プロダクションビルド
npm run build

# ビルド結果のプレビュー
npm run preview

# TypeScript型チェック
npm run typecheck
```

## 物理設定（physics）

xrift.jsonの`world.physics`セクションでワールドの物理動作をカスタマイズできます。

| 設定 | 型 | デフォルト | 説明 |
|------|-----|---------|------|
| `gravity` | number | 9.81 | 重力の強さ |
| `allowInfiniteJump` | boolean | true | 無限ジャンプを許可するか |
| `allowFly` | boolean | true | 浮遊モード（フライモード）を許可するか |
| `respawnThreshold` | number | -10 | この高さ（Y 座標）を下回るとスポーン地点へ戻す。スポーン地点より低くする |

### 例：アスレチックワールド（無限ジャンプ禁止）

```json
{
  "world": {
    "physics": {
      "allowInfiniteJump": false
    }
  }
}
```

### 例：低重力ワールド

```json
{
  "world": {
    "physics": {
      "gravity": 3.0
    }
  }
}
```

## AI Agent Skills

AIコーディングエージェントを使ってワールドを制作する場合、以下のコマンドでXRiftワールド制作に必要な情報をエージェントに取り込めます。

```bash
npx skills add WebXR-JP/xrift-skills
```

対応エージェント: Claude Code, Cursor, Copilot, Codex 等（40以上）

## ドキュメント

ワールド開発の詳細（アセットの読み込み、SpawnPoint、Interactable、useInstanceStateなど）については、公式ドキュメントをご覧ください。

**[docs.xrift.net](https://docs.xrift.net)**

## 関連リンク

- [xrift-world-components](https://github.com/WebXR-JP/xrift-world-components) - ワールド開発用コンポーネントライブラリ
- [xrift-cli](https://github.com/WebXR-JP/xrift-cli) - XRift CLI
- [XRift](https://xrift.net) - XRiftプラットフォーム

## サポート

- Issues: [GitHub Issues](https://github.com/WebXR-JP/xrift-world-template/issues)

## ライセンス

MIT

## agent-workspace での開発

このリポジトリは [usaturn/agent-workspace](https://github.com/usaturn/agent-workspace) の `repo-create` の `xrift-world` profile で、XRift の公式テンプレートから作りました。ここより上はテンプレートの README のままです。開発は agent-workspace の登録プロジェクトとして行い、登録後は agent-workspace の `.agents/projects/xrift-world-southern-islet05.md` の規則を、このリポジトリの `AGENTS.md`・`CLAUDE.md` より優先します。

- リポジトリ: `usaturn/xrift-world-southern-islet05`。XRift のプロジェクト名（`package.json` など）: `xrift-world-southern-islet05`（XRift CLI は小文字の英数字とハイフンの名前しか受け付けないため、リポジトリ名から作りました）
- テンプレートと版: `scripts/template-assets.json` の `template` と `cli`
- 検証入口: `./scripts/verify.sh`（空白の検査、テンプレートの資産の確認、依存の導入、型チェック、`dist/` を消してからのビルド、`xrift check`。警告も失敗にする）。npm への接続が必要で、XRift の認証は不要
- 開発サーバー: `npm ci` の後に `npm run dev`。表示された `Local:` の URL を開き、Ctrl-C で止める

### テンプレートの資産（画像など）

初回 commit はテキストのファイルだけなので、テンプレートの画像などのバイナリは入っていません。一覧は `scripts/template-assets.json` の `assets` にあり、揃うまで検証入口は失敗します。作成後に次の手順で足します。

1. `node scripts/template-assets.mjs restore` を実行する（同じ版のテンプレートを一時ディレクトリに生成し、内容が一覧と一致するものだけを写す。既にあるファイルは変えない）
2. 写したファイルを commit する
3. `./scripts/verify.sh` が通ることを確かめてから、通常の PR で取り込む

資産は差し替えてかまいません。検証入口は、一覧のパスがあり `HEAD` に commit されていることだけを確かめます。パスを変えるときは `scripts/template-assets.json` の `assets` も直します。
