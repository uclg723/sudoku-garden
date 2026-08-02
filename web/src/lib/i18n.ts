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
  | "fixedHint";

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
