/**
 * Multi-language UI strings for VEYLORIA (9 languages).
 */

import type { LanguageCode } from '../data/settings';

export const LANGUAGE_OPTIONS: Array<{ code: LanguageCode; label: string; native: string }> = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'es', label: 'Spanish', native: 'Español' },
  { code: 'fr', label: 'French', native: 'Français' },
  { code: 'de', label: 'German', native: 'Deutsch' },
  { code: 'ja', label: 'Japanese', native: '日本語' },
  { code: 'ko', label: 'Korean', native: '한국어' },
  { code: 'pt', label: 'Portuguese', native: 'Português' },
  { code: 'zh', label: 'Chinese', native: '中文' },
];

export interface TranslationPack {
  playSolo: string;
  playOnline: string;
  friends: string;
  achievements: string;
  missions: string;
  profile: string;
  settings: string;
  signOut: string;
  saveAndClose: string;
  resetAll: string;
  editHud: string;
  testControls: string;
  catControls: string;
  catVibration: string;
  catGraphics: string;
  catAudio: string;
  catHud: string;
  catCamera: string;
  catInventory: string;
  catAccessibility: string;
  catLanguage: string;
  catPrivacy: string;
}

const PACKS: Record<LanguageCode, TranslationPack> = {
  en: {
    playSolo: 'Play Solo',
    playOnline: 'Play Online',
    friends: 'Friends',
    achievements: 'Achievements',
    missions: 'Missions & Tasks',
    profile: 'Profile',
    settings: 'Settings',
    signOut: 'Sign Out',
    saveAndClose: 'Done',
    resetAll: 'Reset All Settings',
    editHud: 'Edit HUD Layout',
    testControls: 'Test Controls',
    catControls: 'Controls & Touch',
    catVibration: 'Vibration & Haptics',
    catGraphics: 'Graphics & Display',
    catAudio: 'Audio Settings',
    catHud: 'Interface & HUD',
    catCamera: 'Camera Settings',
    catInventory: 'Inventory & Gameplay',
    catAccessibility: 'Accessibility',
    catLanguage: 'Language & Region',
    catPrivacy: 'Privacy & Account',
  },
  hi: {
    playSolo: 'अकेले खेलें',
    playOnline: 'ऑनलाइन खेलें',
    friends: 'मित्र',
    achievements: 'उपलब्धियाँ',
    missions: 'मिशन और कार्य',
    profile: 'प्रोफ़ाइल',
    settings: 'सेटिंग्स',
    signOut: 'साइन आउट',
    saveAndClose: 'पूर्ण',
    resetAll: 'सभी सेटिंग्स रीसेट करें',
    editHud: 'HUD लेआउट संपादित करें',
    testControls: 'नियंत्रण जांचें',
    catControls: 'नियंत्रण और टच',
    catVibration: 'वाइब्रेशन और हैप्टिक्स',
    catGraphics: 'ग्राफ़िक्स और डिस्प्ले',
    catAudio: 'ऑडियो सेटिंग्स',
    catHud: 'इंटरफ़ेस और HUD',
    catCamera: 'कैमरा सेटिंग्स',
    catInventory: 'इन्वेंट्री और गेमप्ले',
    catAccessibility: 'सुलभता',
    catLanguage: 'भाषा और क्षेत्र',
    catPrivacy: 'गोपनीयता और खाता',
  },
  es: {
    playSolo: 'Jugar Solo',
    playOnline: 'Jugar Online',
    friends: 'Amigos',
    achievements: 'Logros',
    missions: 'Misiones',
    profile: 'Perfil',
    settings: 'Ajustes',
    signOut: 'Cerrar sesión',
    saveAndClose: 'Listo',
    resetAll: 'Restablecer todo',
    editHud: 'Editar HUD',
    testControls: 'Probar controles',
    catControls: 'Controles y Táctil',
    catVibration: 'Vibración',
    catGraphics: 'Gráficos y Pantalla',
    catAudio: 'Audio',
    catHud: 'Interfaz y HUD',
    catCamera: 'Cámara',
    catInventory: 'Inventario y Juego',
    catAccessibility: 'Accesibilidad',
    catLanguage: 'Idioma y Región',
    catPrivacy: 'Privacidad y Cuenta',
  },
  fr: {
    playSolo: 'Solo',
    playOnline: 'En ligne',
    friends: 'Amis',
    achievements: 'Succès',
    missions: 'Missions',
    profile: 'Profil',
    settings: 'Paramètres',
    signOut: 'Déconnexion',
    saveAndClose: 'Terminé',
    resetAll: 'Tout réinitialiser',
    editHud: 'Éditer le HUD',
    testControls: 'Tester les contrôles',
    catControls: 'Contrôles & Tactile',
    catVibration: 'Vibration',
    catGraphics: 'Graphismes',
    catAudio: 'Audio',
    catHud: 'Interface & HUD',
    catCamera: 'Caméra',
    catInventory: 'Inventaire & Jeu',
    catAccessibility: 'Accessibilité',
    catLanguage: 'Langue & Région',
    catPrivacy: 'Confidentialité',
  },
  de: {
    playSolo: 'Solo spielen',
    playOnline: 'Online spielen',
    friends: 'Freunde',
    achievements: 'Erfolge',
    missions: 'Missionen',
    profile: 'Profil',
    settings: 'Einstellungen',
    signOut: 'Abmelden',
    saveAndClose: 'Fertig',
    resetAll: 'Alles zurücksetzen',
    editHud: 'HUD bearbeiten',
    testControls: 'Steuerung testen',
    catControls: 'Steuerung & Touch',
    catVibration: 'Vibration',
    catGraphics: 'Grafik & Anzeige',
    catAudio: 'Audio',
    catHud: 'Interface & HUD',
    catCamera: 'Kamera',
    catInventory: 'Inventar & Spiel',
    catAccessibility: 'Barrierefreiheit',
    catLanguage: 'Sprache & Region',
    catPrivacy: 'Datenschutz & Konto',
  },
  ja: {
    playSolo: 'ソロで遊ぶ',
    playOnline: 'オンライン',
    friends: 'フレンド',
    achievements: '実績',
    missions: 'ミッション',
    profile: 'プロフィール',
    settings: '設定',
    signOut: 'ログアウト',
    saveAndClose: '完了',
    resetAll: 'すべてリセット',
    editHud: 'HUDを編集',
    testControls: '操作テスト',
    catControls: '操作とタッチ',
    catVibration: '振動・触覚',
    catGraphics: 'グラフィック',
    catAudio: 'オーディオ',
    catHud: 'インターフェース',
    catCamera: 'カメラ',
    catInventory: 'インベントリ',
    catAccessibility: 'アクセシビリティ',
    catLanguage: '言語と地域',
    catPrivacy: 'プライバシー',
  },
  ko: {
    playSolo: '솔로 플레이',
    playOnline: '온라인 플레이',
    friends: '친구',
    achievements: '업적',
    missions: '미션 및 과제',
    profile: '프로필',
    settings: '설정',
    signOut: '로그아웃',
    saveAndClose: '완료',
    resetAll: '모두 초기화',
    editHud: 'HUD 편집',
    testControls: '조작 테스트',
    catControls: '조작 및 터치',
    catVibration: '진동 및 햅틱',
    catGraphics: '그래픽',
    catAudio: '오디오',
    catHud: '인터페이스',
    catCamera: '카메라',
    catInventory: '인벤토리 및 게임',
    catAccessibility: '접근성',
    catLanguage: '언어 및 지역',
    catPrivacy: '개인정보 및 계정',
  },
  pt: {
    playSolo: 'Jogar Solo',
    playOnline: 'Jogar Online',
    friends: 'Amigos',
    achievements: 'Conquistas',
    missions: 'Missões',
    profile: 'Perfil',
    settings: 'Configurações',
    signOut: 'Sair',
    saveAndClose: 'Concluir',
    resetAll: 'Restaurar tudo',
    editHud: 'Editar HUD',
    testControls: 'Testar controles',
    catControls: 'Controles e Toque',
    catVibration: 'Vibração',
    catGraphics: 'Gráficos',
    catAudio: 'Áudio',
    catHud: 'Interface e HUD',
    catCamera: 'Câmera',
    catInventory: 'Inventário e Jogo',
    catAccessibility: 'Acessibilidade',
    catLanguage: 'Idioma e Região',
    catPrivacy: 'Privacidade e Conta',
  },
  zh: {
    playSolo: '单人游玩',
    playOnline: '联机游玩',
    friends: '好友',
    achievements: '成就',
    missions: '任务',
    profile: '个人资料',
    settings: '设置',
    signOut: '退出登录',
    saveAndClose: '完成',
    resetAll: '重置所有设置',
    editHud: '编辑 HUD 布局',
    testControls: '测试操作',
    catControls: '控制与触控',
    catVibration: '震动与触觉',
    catGraphics: '画面与显示',
    catAudio: '音频设置',
    catHud: '界面与 HUD',
    catCamera: '镜头设置',
    catInventory: '背包与玩法',
    catAccessibility: '无障碍',
    catLanguage: '语言与地区',
    catPrivacy: '隐私与账号',
  },
};

export function getTranslations(code: LanguageCode): TranslationPack {
  return PACKS[code] ?? PACKS.en;
}

export function formatNumberLocale(value: number, format: string): string {
  try {
    if (format === 'system') return value.toLocaleString();
    return value.toLocaleString(format);
  } catch {
    return String(value);
  }
}

export function formatClockLocale(date: Date, use24h: boolean, format: string): string {
  try {
    const loc = format === 'system' ? undefined : format;
    return date.toLocaleTimeString(loc, {
      hour: '2-digit',
      minute: '2-digit',
      hour12: !use24h,
    });
  } catch {
    return date.toTimeString().slice(0, 5);
  }
}
