/**
 * Internationalization for Sudoku Garden.
 *
 * Supported languages: English, Traditional Chinese, Simplified Chinese, Japanese.
 * Strings are keyed by a fixed set of ids; lookup falls back to English.
 */
import type { ReactNode } from "react";

export type Language = "en" | "zh-TW" | "zh-CN" | "ja";

export const LANGUAGES: Language[] = ["en", "zh-TW", "zh-CN", "ja"];

export const LANGUAGE_LABELS: Record<Language, string> = {
  en: "English",
  "zh-TW": "繁體中文",
  "zh-CN": "简体中文",
  ja: "日本語",
};

/** All UI string keys. Keep this list authoritative. */
export type StringKey =
  | "appName"
  | "tagline"
  | "continueGame"
  | "newGame"
  | "dailyChallenge"
  | "statistics"
  | "settings"
  | "difficulty"
  | "easy"
  | "medium"
  | "hard"
  | "expert"
  | "start"
  | "notes"
  | "eraser"
  | "undo"
  | "redo"
  | "hint"
  | "mistakes"
  | "time"
  | "pause"
  | "resume"
  | "restart"
  | "newGameTitle"
  | "practiceMode"
  | "dailyTitle"
  | "dailyDoneToday"
  | "completedTitle"
  | "completedSubtitle"
  | "celebrateFast"
  | "celebrateBloom"
  | "youWin"
  | "playAgain"
  | "backHome"
  | "bestTime"
  | "averageTime"
  | "completionRate"
  | "gamesStarted"
  | "gamesCompleted"
  | "currentStreak"
  | "longestStreak"
  | "hintsUsed"
  | "noStatsYet"
  | "theme"
  | "lightTheme"
  | "darkTheme"
  | "calmWarmTheme"
  | "sound"
  | "haptics"
  | "timer"
  | "mistakeLimit"
  | "highlightMatches"
  | "language"
  | "tutorialTitle"
  | "tutorialStep1"
  | "tutorialStep2"
  | "tutorialStep3"
  | "tutorialStep4"
  | "tutorialStep5"
  | "skip"
  | "next"
  | "gotIt"
  | "noContinueGame"
  | "confirmRestart"
  | "confirmRestartDesc"
  | "cancel"
  | "confirm"
  | "practiceOn"
  | "practiceOff"
  | "mistakesOff"
  | "of"
  | "resetStats"
  | "resetStatsConfirm"
  | "mutedDaily"
  | "hintUsed"
  | "noHintsLeft"
  | "loading"
  | "selectCellHint"
  | "fixedHint"
  | "battleTitle"
  | "battleTagline"
  | "modeRace"
  | "modeRaceDesc"
  | "modeGarden"
  | "modeGardenDesc"
  | "nicknameLabel"
  | "nicknamePlaceholder"
  | "createRoom"
  | "joinRoom"
  | "roomCodePlaceholder"
  | "quickMatch"
  | "quickWaiting"
  | "inQueueCount"
  | "fatalNoPlayers"
  | "playersInRoom"
  | "waitingHost"
  | "startBattle"
  | "leaveRoom"
  | "shareCodeHint"
  | "draftTitle"
  | "draftYourTurn"
  | "draftWaiting"
  | "draftAutoNote"
  | "myDigits"
  | "cellsLeft"
  | "liveRank"
  | "unfinished"
  | "hintsLeft"
  | "resultsTitle"
  | "gameOver"
  | "winnerFinished"
  | "winnerMostCells"
  | "oppDigitsNote"
  | "dnf"
  | "lbTitle"
  | "lbSubtitle"
  | "lbEmpty"
  | "lbPts"
  | "lbYou"
  | "lbScoreNote"
  | "fatalRoomFull"
  | "fatalMatchStarted"
  | "fatalNotFound"
  | "fatalLost"
  | "reconnecting"
  | "confirmLeave"
  | "confirmLeaveDesc"
  | "stay";

type Strings = Record<StringKey, string>;

const en: Strings = {
  appName: "Sudoku Garden",
  tagline: "A relaxing daily Sudoku",
  continueGame: "Continue Game",
  newGame: "New Game",
  dailyChallenge: "Daily Challenge",
  statistics: "Statistics",
  settings: "Settings",
  difficulty: "Difficulty",
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  expert: "Expert",
  start: "Start",
  notes: "Notes",
  eraser: "Erase",
  undo: "Undo",
  redo: "Redo",
  hint: "Hint",
  mistakes: "Mistakes",
  time: "Time",
  pause: "Pause",
  resume: "Resume",
  restart: "Restart",
  newGameTitle: "New Game",
  practiceMode: "Practice Mode",
  dailyTitle: "Daily Challenge",
  dailyDoneToday: "Completed today",
  completedTitle: "Puzzle Complete!",
  completedSubtitle: "Nicely done.",
  celebrateFast: "Under 5 minutes — lightning fast!",
  celebrateBloom: "Patience made the garden bloom.",
  youWin: "You solved it",
  playAgain: "Play Again",
  backHome: "Back to Home",
  bestTime: "Best Time",
  averageTime: "Average Time",
  completionRate: "Completion Rate",
  gamesStarted: "Games Started",
  gamesCompleted: "Games Completed",
  currentStreak: "Current Streak",
  longestStreak: "Longest Streak",
  hintsUsed: "Hints Used",
  noStatsYet: "No games played yet. Start one!",
  theme: "Theme",
  lightTheme: "Light",
  darkTheme: "Dark",
  calmWarmTheme: "Calm Warm",
  sound: "Sound Effects",
  haptics: "Haptic Feedback",
  timer: "Timer",
  mistakeLimit: "Mistake Limit",
  highlightMatches: "Highlight Matching Numbers",
  language: "Language",
  tutorialTitle: "Welcome to Sudoku Garden",
  tutorialStep1: "Tap a cell to select it. The row, column, and box light up to guide your eye.",
  tutorialStep2: "Use the number pad below to enter 1–9. Fixed clues stay bold and cannot be changed.",
  tutorialStep3: "Turn on Notes to pencil in small candidates for tricky cells.",
  tutorialStep4: "Mistakes are counted gently. Use Undo or a Hint any time you need a hand.",
  tutorialStep5: "Your game saves automatically — close and reopen anytime to continue.",
  skip: "Skip",
  next: "Next",
  gotIt: "Got it",
  noContinueGame: "No saved game yet",
  confirmRestart: "Restart puzzle?",
  confirmRestartDesc: "Your current progress will be cleared.",
  cancel: "Cancel",
  confirm: "Restart",
  practiceOn: "On",
  practiceOff: "Off",
  mistakesOff: "Off",
  of: "of",
  resetStats: "Reset Statistics",
  resetStatsConfirm: "Erase all your statistics? This cannot be undone.",
  mutedDaily: "Daily complete — see you tomorrow!",
  hintUsed: "Hint placed",
  noHintsLeft: "No empty cells to hint",
  loading: "Preparing puzzle…",
  selectCellHint: "Select a cell to begin",
  fixedHint: "Fixed",
  battleTitle: "Multiplayer",
  battleTagline: "2–4 player online battles",
  modeRace: "Race",
  modeRaceDesc: "Share one board — claim cells before your rivals do",
  modeGarden: "Garden Split",
  modeGardenDesc: "One shared board — each player fills their own digits",
  nicknameLabel: "Nickname",
  nicknamePlaceholder: "Pick a nickname",
  createRoom: "Create room",
  joinRoom: "Join",
  roomCodePlaceholder: "Room code",
  quickMatch: "Quick match",
  quickWaiting: "Looking for players…",
  inQueueCount: "in queue",
  fatalNoPlayers: "No one else is queued right now — try again soon, or create a room for friends",
  playersInRoom: "Players",
  waitingHost: "Waiting for the host to start…",
  startBattle: "Start battle",
  leaveRoom: "Leave room",
  shareCodeHint: "Share this code with friends",
  draftTitle: "Pick your digits",
  draftYourTurn: "Your pick!",
  draftWaiting: "Waiting for the other players…",
  draftAutoNote: "Picks itself after the countdown",
  myDigits: "My digits",
  cellsLeft: "left",
  liveRank: "Live standings",
  unfinished: "Unfinished",
  hintsLeft: "Hints",
  resultsTitle: "Results",
  gameOver: "Game Over",
  winnerFinished: "{name} finished first",
  winnerMostCells: "{name} claimed the most cells",
  oppDigitsNote: "Digits in a rival's colour show where they are",
  dnf: "DNF",
  lbTitle: "Weekly leaderboard",
  lbSubtitle: "Best score this week — lower is better",
  lbEmpty: "Nobody is on the board yet this week. Be the first!",
  lbPts: "pts",
  lbYou: "You",
  lbScoreNote: "Score = finish time + 30s per hint, × difficulty",
  fatalRoomFull: "That room is full",
  fatalMatchStarted: "The battle already started — you can't join mid-game",
  fatalNotFound: "Room not found — check the code",
  fatalLost: "Connection lost",
  reconnecting: "Reconnecting…",
  confirmLeave: "Leave the battle?",
  confirmLeaveDesc: "Leaving counts as unfinished (DNF)",
  stay: "Keep playing",
};

const zhTW: Strings = {
  appName: "數獨花園",
  tagline: "每日放鬆數獨",
  continueGame: "繼續遊戲",
  newGame: "新遊戲",
  dailyChallenge: "每日挑戰",
  statistics: "統計",
  settings: "設定",
  difficulty: "難度",
  easy: "簡單",
  medium: "中等",
  hard: "困難",
  expert: "專家",
  start: "開始",
  notes: "筆記",
  eraser: "擦除",
  undo: "復原",
  redo: "重做",
  hint: "提示",
  mistakes: "錯誤",
  time: "時間",
  pause: "暫停",
  resume: "繼續",
  restart: "重新開始",
  newGameTitle: "新遊戲",
  practiceMode: "練習模式",
  dailyTitle: "每日挑戰",
  dailyDoneToday: "今日已完成",
  completedTitle: "完成！",
  completedSubtitle: "漂亮！",
  celebrateFast: "5 分鐘內完成，快如閃電！",
  celebrateBloom: "耐心讓花園開滿了花。",
  youWin: "你解開了",
  playAgain: "再玩一局",
  backHome: "返回首頁",
  bestTime: "最佳時間",
  averageTime: "平均時間",
  completionRate: "完成率",
  gamesStarted: "開始局數",
  gamesCompleted: "完成局數",
  currentStreak: "目前連續",
  longestStreak: "最長連續",
  hintsUsed: "使用提示數",
  noStatsYet: "尚未玩過任何遊戲，開始一局吧！",
  theme: "主題",
  lightTheme: "淺色",
  darkTheme: "深色",
  calmWarmTheme: "暖意",
  sound: "音效",
  haptics: "震動回饋",
  timer: "計時器",
  mistakeLimit: "錯誤上限",
  highlightMatches: "標記相同數字",
  language: "語言",
  tutorialTitle: "歡迎來到數獨花園",
  tutorialStep1: "點選格子來選取它，列、行與九宮格會亮起以引導你。",
  tutorialStep2: "用下方的數字鍵輸入 1–9。固定的數字保持粗體且無法更改。",
  tutorialStep3: "開啟筆記模式可在格內填入小候選數字。",
  tutorialStep4: "錯誤會溫和地計算，任何時候都能使用復原或提示。",
  tutorialStep5: "遊戲會自動儲存，隨時關閉再開啟都能繼續。",
  skip: "略過",
  next: "下一步",
  gotIt: "知道了",
  noContinueGame: "尚無儲存的遊戲",
  confirmRestart: "重新開始？",
  confirmRestartDesc: "目前的進度將被清除。",
  cancel: "取消",
  confirm: "重新開始",
  practiceOn: "開",
  practiceOff: "關",
  mistakesOff: "關",
  of: "/",
  resetStats: "重設統計",
  resetStatsConfirm: "要清除所有統計資料嗎？此操作無法復原。",
  mutedDaily: "今日挑戰已完成，明天見！",
  hintUsed: "已放入提示",
  noHintsLeft: "沒有可提示的空格",
  loading: "準備棋盤中…",
  selectCellHint: "點選格子開始",
  fixedHint: "固定",
  battleTitle: "多人對戰",
  battleTagline: "2–4 人網上對戰",
  modeRace: "競速對戰",
  modeRaceDesc: "共用一個盤搶填，搶得最多格贏",
  modeGarden: "花園分區",
  modeGardenDesc: "共用一個盤，各自填自己嘅數字",
  nicknameLabel: "暱稱",
  nicknamePlaceholder: "輸入你嘅暱稱",
  createRoom: "開房",
  joinRoom: "加入",
  roomCodePlaceholder: "房間碼",
  quickMatch: "隨機配對",
  quickWaiting: "搵緊對手…",
  inQueueCount: "人排緊隊",
  fatalNoPlayers: "而家冇人排隊，遲啲再試，或者開房約朋友",
  playersInRoom: "玩家",
  waitingHost: "等房主開始…",
  startBattle: "開始對戰",
  leaveRoom: "離開房間",
  shareCodeHint: "分享呢個房間碼俾朋友",
  draftTitle: "揀數字",
  draftYourTurn: "到你揀！",
  draftWaiting: "等緊其他人揀…",
  draftAutoNote: "倒數完會自動隨機揀",
  myDigits: "我嘅數字",
  cellsLeft: "剩",
  liveRank: "即時排名",
  unfinished: "未完成",
  hintsLeft: "提示",
  resultsTitle: "對戰結果",
  gameOver: "遊戲結束",
  winnerFinished: "{name} 搶先完成咗",
  winnerMostCells: "{name} 搶得最多格",
  oppDigitsNote: "對手顏色嘅數字係佢哋已經填嘅格",
  dnf: "未完成",
  lbTitle: "每週排行榜",
  lbSubtitle: "本週最佳成績，分數愈低愈勁",
  lbEmpty: "今個星期仲未有人上榜，做第一個！",
  lbPts: "分",
  lbYou: "你",
  lbScoreNote: "分數 = 完成時間 + 每個提示 30 秒，再乘難度",
  fatalRoomFull: "個房已經滿咗",
  fatalMatchStarted: "對戰已經開始，唔可以中途加入",
  fatalNotFound: "揾唔到呢個房間碼",
  fatalLost: "連線中斷咗",
  reconnecting: "重新連線中…",
  confirmLeave: "離開對戰？",
  confirmLeaveDesc: "離開咗就當未完成（DNF）",
  stay: "繼續玩",
};

const zhCN: Strings = {
  appName: "数独花园",
  tagline: "每日放松数独",
  continueGame: "继续游戏",
  newGame: "新游戏",
  dailyChallenge: "每日挑战",
  statistics: "统计",
  settings: "设置",
  difficulty: "难度",
  easy: "简单",
  medium: "中等",
  hard: "困难",
  expert: "专家",
  start: "开始",
  notes: "笔记",
  eraser: "擦除",
  undo: "撤销",
  redo: "重做",
  hint: "提示",
  mistakes: "错误",
  time: "时间",
  pause: "暂停",
  resume: "继续",
  restart: "重新开始",
  newGameTitle: "新游戏",
  practiceMode: "练习模式",
  dailyTitle: "每日挑战",
  dailyDoneToday: "今日已完成",
  completedTitle: "完成！",
  completedSubtitle: "漂亮！",
  celebrateFast: "5 分钟内完成，快如闪电！",
  celebrateBloom: "耐心让花园开满了花。",
  youWin: "你解开了",
  playAgain: "再来一局",
  backHome: "返回首页",
  bestTime: "最佳时间",
  averageTime: "平均时间",
  completionRate: "完成率",
  gamesStarted: "开始局数",
  gamesCompleted: "完成局数",
  currentStreak: "当前连续",
  longestStreak: "最长连续",
  hintsUsed: "使用提示数",
  noStatsYet: "还没有玩过，开始一局吧！",
  theme: "主题",
  lightTheme: "浅色",
  darkTheme: "深色",
  calmWarmTheme: "暖意",
  sound: "音效",
  haptics: "震动反馈",
  timer: "计时器",
  mistakeLimit: "错误上限",
  highlightMatches: "标记相同数字",
  language: "语言",
  tutorialTitle: "欢迎来到数独花园",
  tutorialStep1: "点选格子来选择它，行、列与九宫格会亮起来引导你。",
  tutorialStep2: "用下方的数字键输入 1–9。固定的数字保持加粗且无法更改。",
  tutorialStep3: "开启笔记模式可在格内填入小候选数字。",
  tutorialStep4: "错误会温和地计算，随时可使用撤销或提示。",
  tutorialStep5: "游戏会自动保存，随时关闭再打开都能继续。",
  skip: "跳过",
  next: "下一步",
  gotIt: "知道了",
  noContinueGame: "尚无保存的游戏",
  confirmRestart: "重新开始？",
  confirmRestartDesc: "当前进度将被清除。",
  cancel: "取消",
  confirm: "重新开始",
  practiceOn: "开",
  practiceOff: "关",
  mistakesOff: "关",
  of: "/",
  resetStats: "重置统计",
  resetStatsConfirm: "要清除所有统计数据吗？此操作无法撤销。",
  mutedDaily: "今日挑战已完成，明天见！",
  hintUsed: "已放入提示",
  noHintsLeft: "没有可提示的空格",
  loading: "准备棋盘中…",
  selectCellHint: "点选格子开始",
  fixedHint: "固定",
  battleTitle: "多人对战",
  battleTagline: "2–4 人在线对战",
  modeRace: "竞速对战",
  modeRaceDesc: "共用一个盘抢填，抢得最多格赢",
  modeGarden: "花园分区",
  modeGardenDesc: "共用一个盘，各自填自己的数字",
  nicknameLabel: "昵称",
  nicknamePlaceholder: "输入你的昵称",
  createRoom: "开房",
  joinRoom: "加入",
  roomCodePlaceholder: "房间码",
  quickMatch: "随机配对",
  quickWaiting: "找对手中…",
  inQueueCount: "人排队中",
  fatalNoPlayers: "现在没人排队，晚点再试，或者开房约朋友",
  playersInRoom: "玩家",
  waitingHost: "等房主开始…",
  startBattle: "开始对战",
  leaveRoom: "离开房间",
  shareCodeHint: "分享这个房间码给朋友",
  draftTitle: "选数字",
  draftYourTurn: "到你选！",
  draftWaiting: "等其他人选…",
  draftAutoNote: "倒數完会自动随机选",
  myDigits: "我的数字",
  cellsLeft: "剩",
  liveRank: "即时排名",
  unfinished: "未完成",
  hintsLeft: "提示",
  resultsTitle: "对战结果",
  gameOver: "游戏结束",
  winnerFinished: "{name} 抢先完成了",
  winnerMostCells: "{name} 抢得最多格",
  oppDigitsNote: "对手颜色的数字是他们已经填的格",
  dnf: "未完成",
  lbTitle: "每周排行榜",
  lbSubtitle: "本周最佳成绩，分数愈低愈强",
  lbEmpty: "这个星期还没人上榜，做第一个！",
  lbPts: "分",
  lbYou: "你",
  lbScoreNote: "分数 = 完成时间 + 每个提示 30 秒，再乘难度",
  fatalRoomFull: "房间已满",
  fatalMatchStarted: "对战已经开始，不能中途加入",
  fatalNotFound: "找不到这个房间码",
  fatalLost: "连线中断了",
  reconnecting: "重新连线中…",
  confirmLeave: "离开对战？",
  confirmLeaveDesc: "离开就算未完成（DNF）",
  stay: "继续玩",
};

const ja: Strings = {
  appName: "数独ガーデン",
  tagline: "ゆったり毎日数独",
  continueGame: "続きから",
  newGame: "新しいゲーム",
  dailyChallenge: "デイリー挑戦",
  statistics: "統計",
  settings: "設定",
  difficulty: "難易度",
  easy: "かんたん",
  medium: "ふつう",
  hard: "むずかしい",
  expert: "エキスパート",
  start: "始める",
  notes: "メモ",
  eraser: "消す",
  undo: "元に戻す",
  redo: "やり直す",
  hint: "ヒント",
  mistakes: "ミス",
  time: "時間",
  pause: "一時停止",
  resume: "再開",
  restart: "やり直す",
  newGameTitle: "新しいゲーム",
  practiceMode: "練習モード",
  dailyTitle: "デイリー挑戦",
  dailyDoneToday: "今日は完了",
  completedTitle: "完成！",
  completedSubtitle: "よくできました。",
  celebrateFast: "5分以内でクリア、電光石火！",
  celebrateBloom: "じっくり解いて、庭に花が咲きました。",
  youWin: "クリアしました",
  playAgain: "もう一度",
  backHome: "ホームへ",
  bestTime: "ベストタイム",
  averageTime: "平均タイム",
  completionRate: "完了率",
  gamesStarted: "開始数",
  gamesCompleted: "完了数",
  currentStreak: "現在の連続",
  longestStreak: "最長連続",
  hintsUsed: "ヒント使用数",
  noStatsYet: "まだゲームがありません。始めてみましょう！",
  theme: "テーマ",
  lightTheme: "ライト",
  darkTheme: "ダーク",
  calmWarmTheme: "ウォーム",
  sound: "効果音",
  haptics: "振動フィードバック",
  timer: "タイマー",
  mistakeLimit: "ミス上限",
  highlightMatches: "同じ数字をハイライト",
  language: "言語",
  tutorialTitle: "数独ガーデンへようこそ",
  tutorialStep1: "マスをタップして選ぶと、行・列・ブロックが光ります。",
  tutorialStep2: "下の数字パッドで 1〜9 を入力。ヒント数字は太字のまま変更できません。",
  tutorialStep3: "メモモードで小さな候補数字を書き込めます。",
  tutorialStep4: "ミスは優しくカウント。いつでも元に戻す・ヒントが使えます。",
  tutorialStep5: "ゲームは自動保存。いつでも閉じて再開できます。",
  skip: "スキップ",
  next: "次へ",
  gotIt: "了解",
  noContinueGame: "保存されたゲームはありません",
  confirmRestart: "やり直しますか？",
  confirmRestartDesc: "現在の進行は消去されます。",
  cancel: "キャンセル",
  confirm: "やり直す",
  practiceOn: "オン",
  practiceOff: "オフ",
  mistakesOff: "オフ",
  of: "/",
  resetStats: "統計をリセット",
  resetStatsConfirm: "すべての統計を消去しますか？元に戻せません。",
  mutedDaily: "今日の挑戦は完了。また明日！",
  hintUsed: "ヒントを置きました",
  noHintsLeft: "ヒントできる空きマスがありません",
  loading: "盤面を準備中…",
  selectCellHint: "マスを選んで開始",
  fixedHint: "固定",
  battleTitle: "マルチプレイ",
  battleTagline: "2〜4人のオンライン対戦",
  modeRace: "レース",
  modeRaceDesc: "盤面を共有してマスを奪い合い、最多マスの人が勝ち",
  modeGarden: "ガーデン分割",
  modeGardenDesc: "共有盤で自分の数字だけを埋める",
  nicknameLabel: "ニックネーム",
  nicknamePlaceholder: "ニックネームを入力",
  createRoom: "ルームを作る",
  joinRoom: "参加",
  roomCodePlaceholder: "ルームコード",
  quickMatch: "クイックマッチ",
  quickWaiting: "対戦相手を探しています…",
  inQueueCount: "人待機中",
  fatalNoPlayers: "今は他に待機中の人がいません。少し待ってからもう一度、またはルームを作って友達を招きましょう",
  playersInRoom: "プレイヤー",
  waitingHost: "ホストの開始を待っています…",
  startBattle: "対戦開始",
  leaveRoom: "ルームを出る",
  shareCodeHint: "このコードを友達に共有しよう",
  draftTitle: "数字を選ぶ",
  draftYourTurn: "あなたの番！",
  draftWaiting: "他のプレイヤーを選択中…",
  draftAutoNote: "カウントダウン後に自動で選ばれます",
  myDigits: "自分の数字",
  cellsLeft: "残り",
  liveRank: "現在の順位",
  unfinished: "未完了",
  hintsLeft: "ヒント",
  resultsTitle: "結果",
  gameOver: "ゲームオーバー",
  winnerFinished: "{name} が先にクリアしました",
  winnerMostCells: "{name} が最多マスを獲得",
  oppDigitsNote: "相手の色の数字は相手が埋めたマスです",
  dnf: "未完了",
  lbTitle: "週間ランキング",
  lbSubtitle: "今週のベストスコア — 小さいほど上位",
  lbEmpty: "今週はまだ誰も載っていません。最初の一人になろう！",
  lbPts: "点",
  lbYou: "あなた",
  lbScoreNote: "スコア = 完成時間 + ヒント1回30秒、× 難易度",
  fatalRoomFull: "そのルームは満員です",
  fatalMatchStarted: "対戦はすでに始まっています。途中参加はできません",
  fatalNotFound: "ルームが見つかりません。コードを確認してください",
  fatalLost: "接続が切れました",
  reconnecting: "再接続中…",
  confirmLeave: "対戦を抜けますか？",
  confirmLeaveDesc: "抜けると未完了（DNF）になります",
  stay: "続ける",
};

export const STRINGS: Record<Language, Strings> = { en, "zh-TW": zhTW, "zh-CN": zhCN, ja };

/** Look up a string in the given language, falling back to English. */
export function t(lang: Language, key: StringKey): string {
  return STRINGS[lang][key] ?? STRINGS.en[key] ?? key;
}

/** Difficulty label in the given language. */
export function difficultyLabel(lang: Language, d: "easy" | "medium" | "hard" | "expert"): string {
  return t(lang, d);
}

/** A value that can be rendered as text (ReactNode) — convenience noop. */
export type TranslateFn = (key: StringKey) => ReactNode;
