export interface PrefectureItem {
  id: string;
  name: string;
  region: string;
  /** Accepted words for low-latency matching (normalized with 都/府/県 stripping) */
  acceptWords: string[];
  /** Custom SVG silhouette path in a 200x200 viewBox */
  svgPath: string;
  /** Specialty / landmark emoji */
  icon: string;
  /** Label shown alongside the icon at 1.5s */
  iconLabel: string;
  /** Text hint revealed at 3.0s */
  hint: string;
  /** Local trivia / dialect message displayed on answer */
  trivia: string;
  /** Celebratory dialect popup on correct answer */
  dialectPraise: string;
  /** Accent color for silhouette glow */
  accentColor: string;
}

/**
 * Sample dataset of 10 iconic Japanese prefectures,
 * structured for seamless expansion to all 47 prefectures.
 */
export const PREFECTURES: PrefectureItem[] = [
  {
    id: 'hokkaido',
    name: '北海道',
    region: '北海道地方',
    acceptWords: ['北海道', 'ほっかいどう'],
    svgPath:
      'M84,22 L104,42 L134,62 L176,56 L160,82 L174,104 L144,116 L124,148 L108,130 L88,128 L76,144 L56,144 L62,168 L44,180 L30,162 L44,132 L66,112 L58,86 L74,60 Z',
    icon: '🦀',
    iconLabel: 'タラバガニ＆時計台',
    hint: '日本最北端！広大な大地とジンギスカン・味噌ラーメンで有名',
    trivia: '面積は日本の約22%！方言「なまら」は「とても・すごく」の意味。',
    dialectPraise: 'なまらすごい！',
    accentColor: '#38bdf8',
  },
  {
    id: 'aomori',
    name: '青森県',
    region: '東北地方',
    acceptWords: ['青森', 'あおもり', '青森県'],
    svgPath:
      'M44,50 L62,48 L66,78 L86,92 L106,82 L100,48 L124,30 L158,34 L152,58 L130,62 L136,104 L164,142 L152,168 L112,160 L82,166 L44,154 L36,120 L52,96 Z',
    icon: '🍎',
    iconLabel: 'りんご＆ねぶた祭',
    hint: '本州最北端！りんご生産量日本一、夏の「ねぶた祭」が大迫力',
    trivia: '津軽半島と下北半島が陸奥湾を囲む形が特徴！方言で「めごい」は可愛い。',
    dialectPraise: 'たんげすごいべ！',
    accentColor: '#fb7185',
  },
  {
    id: 'tokyo',
    name: '東京都',
    region: '関東地方',
    acceptWords: ['東京', 'とうきょう', '東京都'],
    svgPath:
      'M20,86 L54,68 L102,76 L146,72 L178,66 L184,96 L168,124 L152,138 L142,118 L114,124 L74,118 L34,122 Z',
    icon: '🗼',
    iconLabel: '東京タワー＆スカイツリー',
    hint: '日本の首都！渋谷スクランブル交差点や浅草・雷門がある',
    trivia: '実は西の奥多摩や小笠原諸島まで含む！人口は約1,400万人。',
    dialectPraise: 'てやんでぃ最高！',
    accentColor: '#f43f5e',
  },
  {
    id: 'aichi',
    name: '愛知県',
    region: '中部地方',
    acceptWords: ['愛知', 'あいち', '愛知県'],
    svgPath:
      'M34,62 L76,42 L132,36 L176,54 L168,102 L144,126 L160,148 L118,162 L92,146 L112,126 L88,118 L78,158 L56,154 L54,114 L32,102 Z',
    icon: '🏯',
    iconLabel: '金のシャチホコ＆味噌カツ',
    hint: '名古屋城やひつまぶし、世界的な自動車産業の中心地！',
    trivia: '知多半島と渥美半島がカニのハサミのように三河湾を囲む！',
    dialectPraise: 'でらすごいがや！',
    accentColor: '#f59e0b',
  },
  {
    id: 'kyoto',
    name: '京都府',
    region: '近畿地方',
    acceptWords: ['京都', 'きょうと', '京都府'],
    svgPath:
      'M48,26 L78,24 L94,48 L78,66 L104,88 L128,112 L138,148 L124,178 L98,176 L92,144 L76,120 L54,96 L42,62 Z',
    icon: '⛩️',
    iconLabel: '千本鳥居＆金閣寺',
    hint: '千年の古都！清水寺や金閣寺、抹茶スイーツが大人気',
    trivia: '日本海側の天橋立から南の宇治まで南北に長い！方言「おおきに」はありがとう。',
    dialectPraise: 'えらいすごおすな！',
    accentColor: '#a855f7',
  },
  {
    id: 'osaka',
    name: '大阪府',
    region: '近畿地方',
    acceptWords: ['大阪', 'おおさか', '大阪府'],
    svgPath:
      'M108,24 L138,34 L134,76 L144,116 L124,154 L88,178 L58,170 L72,144 L96,120 L92,84 L82,56 Z',
    icon: '🐙',
    iconLabel: 'たこ焼き＆道頓堀',
    hint: '食い倒れの街！通天閣・USJ・お好み焼きとたこ焼きの本場',
    trivia: '面積は全国で2番目に小さいけれど人口は全国3位！大阪湾に沿う三日月形。',
    dialectPraise: 'めっちゃすごいやん！',
    accentColor: '#fb923c',
  },
  {
    id: 'hiroshima',
    name: '広島県',
    region: '中国地方',
    acceptWords: ['広島', 'ひろしま', '広島県'],
    svgPath:
      'M26,76 L64,50 L124,42 L172,56 L176,108 L152,136 L120,132 L104,152 L82,140 L60,152 L34,132 Z',
    icon: '🍁',
    iconLabel: '厳島神社＆もみじ饅頭',
    hint: '海に浮かぶ大鳥居の宮島、広島風お好み焼きと牡蠣が名物！',
    trivia: '瀬戸内海には大小約140もの島々が浮かぶ！方言「ぶち」は「とても」。',
    dialectPraise: 'ぶちすごいのう！',
    accentColor: '#ef4444',
  },
  {
    id: 'fukuoka',
    name: '福岡県',
    region: '九州地方',
    acceptWords: ['福岡', 'ふくおか', '福岡県'],
    svgPath:
      'M44,58 L84,48 L120,34 L164,52 L170,88 L150,118 L128,128 L120,160 L82,164 L74,132 L46,120 L34,94 Z',
    icon: '🍜',
    iconLabel: '博多ラーメン＆明太子',
    hint: '九州最大の都市・博多！豚骨ラーメンと屋台グルメの聖地',
    trivia: 'あまおう苺や太宰府天満宮も名物！方言「ばり」は「すごく・めっちゃ」。',
    dialectPraise: 'ばりすごか〜！',
    accentColor: '#ec4899',
  },
  {
    id: 'kagoshima',
    name: '鹿児島県',
    region: '九州地方',
    acceptWords: ['鹿児島', 'かごしま', '鹿児島県'],
    svgPath:
      'M56,36 L108,32 L148,54 L158,108 L140,162 L116,174 L106,132 L116,96 L94,88 L88,128 L74,162 L46,154 L42,108 L52,72 Z',
    icon: '🌋',
    iconLabel: '桜島＆黒豚・さつまいも',
    hint: '活火山「桜島」がシンボル！西郷隆盛ゆかりの地＆屋久島もある',
    trivia: '薩摩半島と大隅半島が錦江湾を抱く独特のシルエット！方言「わっぜ」は超すごい。',
    dialectPraise: 'わっぜすごか！',
    accentColor: '#f97316',
  },
  {
    id: 'okinawa',
    name: '沖縄県',
    region: '沖縄地方',
    acceptWords: ['沖縄', 'おきなわ', '沖縄県'],
    svgPath:
      'M154,28 L166,44 L144,78 L122,96 L112,124 L92,150 L74,168 L58,162 L76,134 L94,104 L118,74 L138,44 Z M34,154 L46,150 L44,164 L32,164 Z M130,156 L142,154 L138,166 L128,164 Z',
    icon: '🌺',
    iconLabel: 'シーサー＆美ら海水族館',
    hint: '日本最南端の南国リゾート！首里城・ゴーヤーチャンプルー・青い海',
    trivia: '160以上の島々からなる！方言「ちばりよー」は頑張れ、「でーじ」はとても。',
    dialectPraise: 'でーじすごいさー！',
    accentColor: '#22d3ee',
  },
];

export function shufflePrefectures(count = 6): PrefectureItem[] {
  const copy = [...PREFECTURES];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, Math.min(count, copy.length));
}
