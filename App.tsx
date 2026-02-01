
import React, { useState, useEffect, useCallback, useMemo, memo } from 'react';
import { BeadColor, GridData, GridCell } from './types';
import { BEAD_LIBRARY } from './constants/beads';
import { generatePattern } from './services/ollamaService';
import { processImage } from './services/imageProcessor';

// 预先创建色库索引以提升查找性能
const BEAD_MAP = new Map(BEAD_LIBRARY.map(b => [b.id, b]));

const USER_STORAGE_KEY = 'pixel_planner_users_v2';
const SESSION_STORAGE_KEY = 'pixel_planner_session_v2';
const REMEMBERED_USERNAME_KEY = 'pixel_planner_username_v2';

const createInitialAvatar = (name: string, size: number = 96) => {
  const trimmed = name.trim();
  const initial = (trimmed[0] || '?').toUpperCase();
  const hue = (initial.charCodeAt(0) * 47) % 360;
  const bg = `hsl(${hue},70%,45%)`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" rx="${size / 2}" fill="${bg}"/><text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" font-family="Arial, Helvetica, sans-serif" font-size="${size * 0.5}" fill="#fff" font-weight="700">${initial}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

// 抽取 PixelCell 组件并使用 React.memo 优化性能
const PixelCell = memo(({ 
  cell, 
  rIdx, 
  cIdx, 
  cellSize,
  showLabels,
  bgTheme,
  onMouseDown, 
  onMouseEnter 
}: { 
  cell: GridCell, 
  rIdx: number, 
  cIdx: number, 
  cellSize: number,
  showLabels: boolean,
  bgTheme: 'dark' | 'light',
  onMouseDown: (r: number, c: number) => void,
  onMouseEnter: (r: number, c: number, e: React.MouseEvent, cell: GridCell) => void
}) => {
  const bead = cell.beadId ? BEAD_MAP.get(cell.beadId) : null;
  const displayColor = cell.color || bead?.hex || 'transparent';
  
  const shouldShowText = showLabels;
  
  // 动态计算字体大小
  const fontSize = Math.max(4, Math.floor(cellSize * 0.4));
  
  return (
    <div
      onMouseDown={() => onMouseDown(rIdx, cIdx)}
      onMouseEnter={(e: React.MouseEvent) => onMouseEnter(rIdx, cIdx, e, cell)}
      className="pixel-cell flex items-center justify-center cursor-crosshair transition-all relative group"
      style={{ 
        width: cellSize,
        height: cellSize,
        backgroundColor: cell.beadId ? 'transparent' : (bgTheme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'),
        // 移除默认圆角，改用方框高光
        borderRadius: '0px',
        // 增加极其细微的边框，模拟底板质感但不显眼
        boxShadow: bgTheme === 'dark' ? 'inset 0 0 0 0.5px rgba(255,255,255,0.05)' : 'inset 0 0 0 0.5px rgba(0,0,0,0.05)'
      }}
    >
      {/* 鼠标悬停时的方框高光 - 根据主题调整颜色 */}
      <div className={`absolute inset-0 z-20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none border-2 ${
        bgTheme === 'dark' 
          ? 'border-white/80 shadow-[0_0_8px_rgba(255,255,255,0.5)]' 
          : 'border-slate-800/80 shadow-[0_0_8px_rgba(0,0,0,0.2)]'
      }`} />

      {/* 底板插槽效果 - 仅在没有珠子时显示中心点 */}
      {!cell.beadId && (
        <div className={`w-[20%] h-[20%] rounded-full ${bgTheme === 'dark' ? 'bg-white/10' : 'bg-black/5'}`} />
      )}

      {cell.beadId && (
        <div 
          className="w-[90%] h-[90%] rounded-full shadow-lg flex items-center justify-center relative overflow-hidden transition-transform group-hover:scale-105"
          style={{ 
            backgroundColor: displayColor,
            boxShadow: `inset -2px -2px 4px rgba(0,0,0,0.3), inset 2px 2px 4px rgba(255,255,255,0.2), 0 2px 4px rgba(0,0,0,0.4)`
          }}
        >
          {/* 珠子中心孔 */}
          <div className="w-1/3 h-1/3 rounded-full bg-black/20 shadow-inner" />
          
          {/* 高光效果 */}
          <div className="absolute top-[15%] left-[15%] w-1/4 h-1/4 bg-white/20 rounded-full blur-[1px]" />

          {shouldShowText && (
            <span 
              className="absolute inset-0 flex items-center justify-center font-black pointer-events-none select-none drop-shadow-sm"
              style={{ 
                color: cell.textColor || (bead ? (parseInt(bead.hex.slice(1,3), 16) * 0.299 + parseInt(bead.hex.slice(3,5), 16) * 0.587 + parseInt(bead.hex.slice(5,7), 16) * 0.114 > 128 ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.8)') : 'white'),
                fontSize: `${fontSize}px`,
                transform: 'scale(0.8)'
              }}
            >
              {cell.beadId}
            </span>
          )}
        </div>
      )}
    </div>
  );
});

const App: React.FC = () => {
  const [gridSize, setGridSize] = useState(16);
  const [gridWidth, setGridWidth] = useState(16);
  const [gridHeight, setGridHeight] = useState(16);
  const [grid, setGrid] = useState<GridData>(() => 
    Array(16).fill(null).map(() => 
      Array(16).fill(null).map(() => ({ beadId: null }))
    )
  );
  const [selectedColor, setSelectedColor] = useState<BeadColor | null>(BEAD_LIBRARY[0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDrawing, setIsDrawing] = useState(false);
  const [eraserMode, setEraserMode] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [excludedBeadIds, setExcludedBeadIds] = useState<Set<string>>(new Set());
  const [hoveredCellInfo, setHoveredCellInfo] = useState<{ beadId: string, hex: string, name: string, mardId?: string, x: number, y: number } | null>(null);
  const [imageParams, setImageParams] = useState({
    width: 60, // 默认宽度改为 60，兼顾清晰度与性能
    threshold: 30,
    mode: 'cartoon'
  });

  // UI 优化状态
  const [sidebarWidth, setSidebarWidth] = useState(320);
  const [showLabels, setShowLabels] = useState(true);
  const [isStatsExpanded, setIsStatsExpanded] = useState(true);
  const [isResizing, setIsResizing] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [language, setLanguage] = useState<'zh' | 'en'>('zh');
  const [bgTheme, setBgTheme] = useState<'dark' | 'light'>('dark');
  const [isTweezerActive, setIsTweezerActive] = useState(false);
  const [isProductionMode, setIsProductionMode] = useState(false);

  // 国际化词典
  const translations = {
    zh: {
      title: 'Pixel Planner',
      subtitle: '专业级像素拼豆设计工坊',
      canvasSettings: '画布设置',
      showLabels: '显示标号',
      size: '尺寸',
      eraser: '橡皮擦',
      pencil: '画笔模式',
      clearGrid: '清空画布',
      searchColor: '搜索颜色 (ID/MARD/名称)',
      searchPlaceholder: '例如: H5 或 C13...',
      seriesRecommend: '同系列推荐',
      aiCreative: 'AI 智能创意',
      aiPlaceholder: '描述你想要的图案...',
      generate: '生成图案',
      stats: '用量统计',
      total: '总计',
      export: '导出图纸',
      trialMode: '试用模式',
      remaining: '剩余时间',
      login: '登录',
      register: '注册',
      username: '用户名',
      password: '密码',
      confirmPassword: '确认密码',
      sessionDuration: '登录有效期(天)',
      uploadAvatar: '上传头像',
      skip: '跳过',
      rememberMe: '记住我',
      back: '返回',
      standardColor: '标准色',
      theme: '背景',
      lang: '语言',
      themeDark: '深色',
      themeLight: '浅色',
      langZh: '中文',
      langEn: 'English',
      currentTool: '当前工具',
      currentColor: '当前颜色',
      exportWork: '导出作品',
      systemSettings: '系统设置',
      logout: '退出登录',
      activePro: '已激活专业版',
      buyPro: '购买使用',
      pixelArtIntro: '拼豆是小型热熔珠。在底板上创建您的设计，熨烫使珠子融合在一起，享受您的像素艺术杰作！',
      effectDisplay: '效果展示',
      manualEdit: '进入手动编辑模式',
      downloadPattern: '下载拼豆图纸',
      removeNoise: '去除杂色',
      removeNoiseDesc: '点击下方列表中的颜色可将其从可用列表中排除。',
      totalBeads: '总计',
      colorCount: '共 {n} 色',
      inventory: '用色清单',
      exclude: '排除此色',
      unexclude: '取消排除',
      emptyInventory: '网格中还没有珠子',
      beadUnit: '颗',
      density: '横轴密度',
      threshold: '颜色阈值',
      uploadAndPixel: '上传并像素化',
      aiThinking: 'AI 正在构思...',
      aiThinkingDesc: '正在根据描述生成拼豆图案',
      tweezer: '夹子',
      settings: '系统设置',
      beads: '颗',
      colors: '颜色',
      generating: '生成中',
      productionMode: '制作模式',
      productionProgress: '制作进度',
      currentBead: '当前颜色',
      nextBead: '下一颗',
      finishProduction: '退出制作',
      placed: '已放置'
    },
    en: {
      title: 'Pixel Planner',
      subtitle: 'Professional Pixel Bead Studio',
      canvasSettings: 'Canvas Settings',
      showLabels: 'Labels',
      size: 'Size',
      eraser: 'Eraser',
      pencil: 'Pencil',
      clearGrid: 'Clear',
      searchColor: 'Search Color (ID/MARD/Name)',
      searchPlaceholder: 'e.g. H5 or C13...',
      seriesRecommend: 'Recommendations',
      aiCreative: 'AI Creative',
      aiPlaceholder: 'Describe pattern...',
      generate: 'Generate',
      stats: 'Statistics',
      total: 'Total',
      export: 'Export',
      trialMode: 'Trial Mode',
      remaining: 'Remaining',
      login: 'Login',
      register: 'Register',
      username: 'Username',
      password: 'Password',
      confirmPassword: 'Confirm Password',
      sessionDuration: 'Session Days',
      uploadAvatar: 'Upload Avatar',
      skip: 'Skip',
      rememberMe: 'Remember Me',
      back: 'Back',
      standardColor: 'Standard',
      theme: 'Theme',
      lang: 'Lang',
      themeDark: 'Dark',
      themeLight: 'Light',
      langZh: 'ZH',
      langEn: 'EN',
      currentTool: 'Tool',
      currentColor: 'Color',
      exportWork: 'Export',
      systemSettings: 'Settings',
      logout: 'Logout',
      activePro: 'PRO Active',
      buyPro: 'Buy PRO',
      pixelArtIntro: 'Perler beads are small heat-activated beads. Create your design on a pegboard, iron to fuse them, and enjoy your pixel art masterpiece!',
      effectDisplay: 'Preview',
      manualEdit: 'Manual Edit Mode',
      downloadPattern: 'Download Pattern',
      removeNoise: 'Color Filter',
      removeNoiseDesc: 'Click colors below to exclude them from the available list.',
      totalBeads: 'Total',
      colorCount: '{n} colors',
      inventory: 'INVENTORY',
      exclude: 'Exclude',
      unexclude: 'Include',
      emptyInventory: 'No beads in grid yet',
      beadUnit: 'pcs',
      density: 'Density',
      threshold: 'Threshold',
      uploadAndPixel: 'Upload & Pixelate',
      aiThinking: 'AI Thinking...',
      aiThinkingDesc: 'Generating pattern from description',
      tweezer: 'Tweezer',
      settings: 'Settings',
      beads: 'pcs',
      colors: 'colors',
      generating: 'Generating',
      productionMode: 'Production',
      productionProgress: 'Progress',
      currentBead: 'Current',
      nextBead: 'Next',
      finishProduction: 'Exit Production',
      placed: 'Placed'
    }
  };

  const t = translations[language];

  // 处理侧边栏拉伸
  const startResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
  }, []);

  const resizeSidebar = useCallback((e: MouseEvent) => {
    if (isResizing) {
      const newWidth = e.clientX;
      if (newWidth >= 240 && newWidth <= 600) {
        setSidebarWidth(newWidth);
      }
    }
  }, [isResizing]);

  useEffect(() => {
    if (isResizing) {
      window.addEventListener('mousemove', resizeSidebar);
      window.addEventListener('mouseup', stopResizing);
    } else {
      window.removeEventListener('mousemove', resizeSidebar);
      window.removeEventListener('mouseup', stopResizing);
    }
    return () => {
      window.removeEventListener('mousemove', resizeSidebar);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [isResizing, resizeSidebar, stopResizing]);

  // 权限相关状态
  const [isVip, setIsVip] = useState(false);

  // 登录相关状态
  const [showWelcomeScreen, setShowWelcomeScreen] = useState(true);
  const [isTrialActive, setIsTrialActive] = useState(false);
  const [trialTimeLeft, setTrialTimeLeft] = useState(180); 
  const [showUserLogin, setShowUserLogin] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [username, setUsername] = useState(() => localStorage.getItem(REMEMBERED_USERNAME_KEY) || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [sessionDays, setSessionDays] = useState(7);
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [currentAvatar, setCurrentAvatar] = useState<string | null>(null);
  const [uiMessage, setUiMessage] = useState<{ text: string; type: 'error' | 'success' | 'info' } | null>(null);
  const [messageVisible, setMessageVisible] = useState(false);

  const showMsg = (text: string, type: 'error' | 'success' | 'info' = 'info', duration = 2500) => {
    setUiMessage({ text, type });
    setMessageVisible(true);
    window.setTimeout(() => setMessageVisible(false), Math.max(0, duration - 250));
    window.setTimeout(() => setUiMessage(null), duration);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setAvatarDataUrl(result);
    };
    reader.readAsDataURL(file);
  };

  const readUsers = () => {
    return JSON.parse(localStorage.getItem(USER_STORAGE_KEY) || '{}') as Record<string, { password: string; sessionDays: number; avatar: string; isVip: boolean }>;
  };
  const persistSession = (name: string, days: number) => {
    const expiresAt = Date.now() + days * 24 * 60 * 60 * 1000;
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ username: name, expiresAt }));
  };
  const handleUserAuth = () => {
    if (!username || !password) {
      showMsg('请输入用户名和密码', 'error');
      return;
    }
    if (password.length < 6) {
      showMsg('密码长度至少为 6 位', 'error');
      return;
    }
    const users = readUsers();
    if (isRegistering) {
      if (password !== confirmPassword) {
        showMsg('两次输入的密码不一致', 'error');
        return;
      }
      if (users[username]) {
        showMsg('该用户名已注册，请直接登录', 'info');
        setIsRegistering(false);
        return;
      }
      const avatar = avatarDataUrl || createInitialAvatar(username);
      users[username] = { password, isVip: true, sessionDays, avatar };
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(users));
      persistSession(username, sessionDays);
      setCurrentUser(username);
      setCurrentAvatar(avatar);
      localStorage.setItem('pixel_planner_current_user', username);
      showMsg('🎉 注册成功，已登录！', 'success');
    } else {
      const user = users[username];
      if (!user || user.password !== password) {
        showMsg('用户名或密码错误', 'error');
        return;
      }
      persistSession(username, user.sessionDays || sessionDays);
      setCurrentUser(username);
      setCurrentAvatar(user.avatar || createInitialAvatar(username));
       localStorage.setItem('pixel_planner_current_user', username);
      showMsg('🎉 登录成功，欢迎回来！', 'success');
    }
    setIsVip(true);
    setIsTrialActive(false);
    setShowWelcomeScreen(false);
    localStorage.removeItem('pixel_planner_trial_end');
    if (rememberMe) {
      localStorage.setItem(REMEMBERED_USERNAME_KEY, username);
    } else {
      localStorage.removeItem(REMEMBERED_USERNAME_KEY);
    }
  };

  // 退出登录
  const handleLogout = () => {
    setIsVip(false);
    setIsTrialActive(false);
    setShowWelcomeScreen(true);
    setCurrentUser(null);
    setCurrentAvatar(null);
    localStorage.removeItem('pixel_planner_vip');
    localStorage.removeItem('pixel_planner_current_user');
    localStorage.removeItem(SESSION_STORAGE_KEY);
    // 不再删除试用记录，以保存计时纪录
  };

  // 初始化检查本地存储
  useEffect(() => {
    const savedVip = localStorage.getItem('pixel_planner_vip');
    if (savedVip === 'true') {
      setIsVip(true);
      setShowWelcomeScreen(false);
      return;
    }

    const sessionRaw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (sessionRaw) {
      try {
        const session = JSON.parse(sessionRaw) as { username: string; expiresAt: number };
        if (session.expiresAt > Date.now()) {
          const users = readUsers();
          const user = users[session.username];
          setIsVip(true);
          setShowWelcomeScreen(false);
          setCurrentUser(session.username);
          setCurrentAvatar(user?.avatar || createInitialAvatar(session.username));
          localStorage.setItem('pixel_planner_current_user', session.username);
          return;
        } else {
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      } catch {}
    }

    // 检查是否有正在进行的试用
    const trialEndTime = localStorage.getItem('pixel_planner_trial_end');
    if (trialEndTime) {
      const remaining = Math.floor((parseInt(trialEndTime) - Date.now()) / 1000);
      if (remaining > 0) {
        setTrialTimeLeft(remaining);
        setIsTrialActive(true);
        setShowWelcomeScreen(false);
      } else {
        // 试用已过期
        setIsTrialActive(false);
        setTrialTimeLeft(0);
        setShowWelcomeScreen(true); // 重新显示欢迎页
      }
    }
  }, []);

  // 试用倒计时逻辑
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isTrialActive && trialTimeLeft > 0) {
      timer = setInterval(() => {
        setTrialTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsTrialActive(false);
            localStorage.removeItem('pixel_planner_trial_end'); // 试用结束后移除，或标记为已试用
            setShowWelcomeScreen(true); // 试用结束，返回欢迎页
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isTrialActive, trialTimeLeft]);

  // 开始/恢复试用
  const startTrial = () => {
    const TRIAL_DURATION = 180;
    const now = Date.now();
    const used = localStorage.getItem('pixel_planner_trial_used') === 'true';
    const savedEndTimeStr = localStorage.getItem('pixel_planner_trial_end');
    if (savedEndTimeStr) {
      const savedEndTime = parseInt(savedEndTimeStr);
      if (savedEndTime > now) {
        const remaining = Math.floor((savedEndTime - now) / 1000);
        setTrialTimeLeft(remaining);
        setIsTrialActive(true);
        setShowWelcomeScreen(false);
        return;
      } else {
        localStorage.removeItem('pixel_planner_trial_end');
      }
    }
    if (used) {
      showMsg('试用已结束，请登录后再使用', 'info');
      setIsTrialActive(false);
      setShowWelcomeScreen(true);
      return;
    }
    const endTime = now + TRIAL_DURATION * 1000;
    localStorage.setItem('pixel_planner_trial_end', endTime.toString());
    localStorage.setItem('pixel_planner_trial_used', 'true');
    setTrialTimeLeft(TRIAL_DURATION);
    setIsTrialActive(true);
    setShowWelcomeScreen(false);
  };

  // 格式化时间显示 (MM:SS)
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // 统计色号用量
  const beadStats = useMemo(() => {
    const stats: Record<string, number> = {};
    grid.forEach((row: GridCell[]) => {
      row.forEach((cell: GridCell) => {
        if (cell.beadId) {
          stats[cell.beadId] = (stats[cell.beadId] || 0) + 1;
        }
      });
    });
    return Object.entries(stats)
      .map(([id, count]) => ({
        id,
        count,
        bead: BEAD_MAP.get(id)
      }))
      .filter(item => item.bead)
      .sort((a, b) => b.count - a.count);
  }, [grid]);

  const totalBeads = useMemo(() => beadStats.reduce((sum: number, item: any) => sum + item.count, 0), [beadStats]);

  // 计算单元格大小以保持正方形
  const cellSize = useMemo(() => {
    if (gridWidth > 150) return 4;
    if (gridWidth > 100) return 6;
    if (gridWidth > 60) return 8;
    if (gridWidth > 40) return 12;
    return 20;
  }, [gridWidth]);

  // 切换排除色号
  const toggleExcludeBead = useCallback((id: string) => {
    setExcludedBeadIds((prev: Set<string>) => {
      const newExcluded = new Set(prev);
      if (newExcluded.has(id)) newExcluded.delete(id);
      else newExcluded.add(id);
      return newExcluded;
    });
  }, []);

  // Filter beads based on set size, brand and search
  const filteredBeads = useMemo(() => {
    return BEAD_LIBRARY.filter(bead => {
      // 仅支持 COCO 品牌
      if (bead.brand !== 'COCO') return false;

      const matchesSearch = bead.id.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          bead.name.includes(searchQuery) ||
                          (bead.mardId && bead.mardId !== '-' && bead.mardId.toLowerCase().includes(searchQuery.toLowerCase()));
      
      // 仅使用基础颜色 (左侧颜色)
      return matchesSearch && bead.isBasic;
    }).sort((a, b) => {
      // 优先按系列排序，然后按 ID 排序
      if (a.series !== b.series) return a.series.localeCompare(b.series);
      return a.id.localeCompare(b.id, undefined, { numeric: true, sensitivity: 'base' });
    });
  }, [searchQuery]);

  // Current series colors
  const seriesColors = useMemo(() => {
    if (!selectedColor) return [];
    return BEAD_LIBRARY.filter(b => 
      b.brand === 'COCO' && 
      b.series === selectedColor.series && 
      b.id !== selectedColor.id &&
      b.isBasic
    ).slice(0, 10);
  }, [selectedColor]);

  const handleCellClick = useCallback((row: number, col: number) => {
    setGrid(prevGrid => {
      const targetBeadId = eraserMode ? null : (selectedColor?.id || null);
      if (prevGrid[row][col].beadId === targetBeadId) return prevGrid;
      
      const newGrid = [...prevGrid];
      newGrid[row] = [...newGrid[row]];
      newGrid[row][col] = { ...newGrid[row][col], beadId: targetBeadId };
      return newGrid;
    });
  }, [eraserMode, selectedColor]);

  const handleMouseEnter = useCallback((row: number, col: number, e: React.MouseEvent, cell: GridCell) => {
    // 处理画笔逻辑
    if (isDrawing) {
      handleCellClick(row, col);
    }

    // 处理全局 Tooltip 逻辑
    if (cell?.beadId) {
      const bead = BEAD_MAP.get(cell.beadId);
      if (bead) {
        const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
        setHoveredCellInfo({
          beadId: cell.beadId,
          hex: bead.hex,
          name: bead.name,
          mardId: bead.mardId,
          x: rect.left + rect.width / 2,
          y: rect.top
        });
      }
    } else {
      setHoveredCellInfo(null);
    }
  }, [isDrawing, handleCellClick]);

  const clearGrid = useCallback(() => {
    setGrid(prev => prev.map(row => row.map(() => ({ beadId: null }))));
  }, []);

  const handleAIGenerate = async () => {
    if (!aiPrompt) return;
    setIsGenerating(true);
    try {
      const result = await generatePattern(aiPrompt, gridSize);
      setGridWidth(gridSize);
      setGridHeight(gridSize);
      const newGrid: GridData = result.grid.map(row => 
        row.map(cell => ({ beadId: cell }))
      );
      setGrid(newGrid);
    } catch (error) {
      console.error(error);
      alert('AI 生成失败，请尝试更简单的描述或检查网络连接。');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsProcessingImage(true);
    try {
      // 使用 imageParams 中的 width 作为 maxSize
      // 根据用户要求，排版（图片处理）时只使用“左边”颜色（即 Basic 级别）
      const result = await processImage(file, imageParams.width, BEAD_LIBRARY.filter(b => b.isBasic), imageParams.threshold);
      setGridWidth(result.width);
      setGridHeight(result.height);
      setGrid(result.grid);
      setExcludedBeadIds(new Set()); // 上传新图片时重置排除列表
    } catch (error) {
      console.error(error);
      alert('图片处理失败，请重试。');
    } finally {
      setIsProcessingImage(false);
      // 清空 input 以便下次上传同一张图片
      event.target.value = '';
    }
  };

  const exportAsImage = () => {
    alert('作品已保存到本地存储（模拟）。');
  };

  return (
    <div className={`flex h-screen overflow-hidden relative transition-colors duration-300 ${
      bgTheme === 'dark' 
        ? 'bg-[#0a0a0c] text-slate-300' 
        : 'bg-slate-50 text-slate-600'
    } ${isResizing ? 'cursor-col-resize select-none' : ''} ${isTweezerActive ? 'cursor-tweezer' : ''} ${isProductionMode ? 'production-mode' : ''}`}>
      <style>{`
        .cursor-tweezer {
          cursor: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2l4 4-4 4"/><path d="M17 22l-4-4 4-4"/><path d="M2 7l4 4-4 4"/><path d="M22 17l-4-4 4-4"/></svg>'), auto;
        }
        @keyframes softFadeIn {
          0% { opacity: 0; transform: translateY(-4px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes softFadeOut {
          0% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(-4px); }
        }
        .fade-in-soft { animation: softFadeIn 250ms ease forwards; }
        .fade-out-soft { animation: softFadeOut 250ms ease forwards; }
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        @keyframes bounce-slow {
          0%, 100% { transform: translateY(0) rotate(12deg); }
          50% { transform: translateY(-10px) rotate(12deg); }
        }
        .animate-bounce-slow {
          animation: bounce-slow 3s ease-in-out infinite;
        }
        @keyframes gradient-xy {
          0%, 100% { background-size: 400% 400%; background-position: left center; }
          50% { background-size: 400% 400%; background-position: right center; }
        }
        .animate-gradient-xy {
          animation: gradient-xy 15s ease infinite;
        }
      `}</style>
      {/* 欢迎界面/试用提示遮罩 */}
      {showWelcomeScreen && (
        <div className={`fixed inset-0 z-[300] flex items-center justify-center backdrop-blur-xl animate-in fade-in duration-500 overflow-hidden ${
          bgTheme === 'dark' ? 'bg-[#0a0a0c]/90' : 'bg-white/80'
        }`}>
          {/* 背景动态装饰 */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/20 rounded-full blur-[120px] animate-blob" />
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-500/20 rounded-full blur-[120px] animate-blob animation-delay-2000" />
            <div className="absolute top-[30%] right-[10%] w-[30%] h-[30%] bg-purple-500/20 rounded-full blur-[120px] animate-blob animation-delay-4000" />
          </div>

          <div className="max-w-md w-full mx-4 text-center space-y-10 animate-in zoom-in-95 slide-in-from-bottom-10 duration-700 relative z-10">
            <div className="space-y-4">
              <div className="w-28 h-28 bg-gradient-to-tr from-blue-600 to-indigo-700 rounded-[2.5rem] flex items-center justify-center mx-auto shadow-[0_20px_50px_rgba(37,99,235,0.3)] rotate-12 border border-white/10 animate-bounce-slow">
                <span className="text-6xl text-white drop-shadow-lg">◈</span>
              </div>
              <h1 className={`text-5xl font-black tracking-tight ${bgTheme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                {t.title}
              </h1>
              <p className="text-slate-500 text-lg font-medium">
                {t.subtitle}
              </p>
            </div>

            <div className={`p-10 rounded-[2.5rem] border shadow-2xl space-y-8 transition-all duration-500 relative group overflow-hidden ${
              bgTheme === 'dark' 
                ? 'bg-[#121214]/80 border-white/5' 
                : 'bg-white/80 border-slate-200'
            }`}>
              {/* 边缘渐变光晕效果 */}
              <div className="absolute inset-0 p-[2px] rounded-[2.5rem] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500">
                <div className="w-full h-full rounded-[2.4rem] bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-500 animate-gradient-xy opacity-20" />
              </div>
              <div className="absolute -inset-[1px] bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-blue-500/20 rounded-[2.5rem] blur-sm opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              
              <div className="relative z-10">
                {uiMessage && (
                  <div className={`mb-3 px-3 py-2 rounded-lg text-xs font-medium border ${messageVisible ? 'fade-in-soft' : 'fade-out-soft'} ${
                    uiMessage.type === 'error'
                      ? (bgTheme === 'dark' ? 'bg-red-500/10 border-red-500/30 text-red-300' : 'bg-red-50 border-red-200 text-red-700')
                      : uiMessage.type === 'success'
                      ? (bgTheme === 'dark' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-emerald-50 border-emerald-200 text-emerald-700')
                      : (bgTheme === 'dark' ? 'bg-white/5 border-white/10 text-slate-300' : 'bg-slate-50 border-slate-200 text-slate-700')
                  }`}>
                    {uiMessage.text}
                  </div>
                )}
                {!showUserLogin ? (
                <>
                  <div className="space-y-4">
                    <button 
                      onClick={() => setShowUserLogin(true)}
                      className={`w-full py-4 rounded-xl font-bold text-lg transition-all border ${
                        bgTheme === 'dark' 
                          ? 'bg-white text-black hover:bg-slate-100' 
                          : 'bg-indigo-600 text-white hover:bg-indigo-700'
                      }`}
                    >
                      {t.login} / {t.register}
                    </button>
                    <button 
                      onClick={startTrial}
                      className={`w-full py-4 rounded-xl font-bold text-lg transition-all border ${
                        bgTheme === 'dark' 
                          ? 'bg-white/5 text-white border-white/10 hover:bg-white/10' 
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                    >
                      {t.trialMode}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">
                    {t.pixelArtIntro.slice(0, 30)}...
                  </p>
                </>
              ) : (
                <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
                  <div className="text-left space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase ml-1">{t.username}</label>
                      <input 
                        type="text" 
                        placeholder={t.username + "..."} 
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className={`w-full p-4 border rounded-xl outline-none transition ${
                          bgTheme === 'dark' 
                            ? 'bg-white/[0.03] border-white/10 text-white focus:border-indigo-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
                        }`}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold text-slate-500 uppercase ml-1">{t.password}</label>
                      <input 
                        type="password" 
                        placeholder={t.password + "..."} 
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleUserAuth()}
                        className={`w-full p-4 border rounded-xl outline-none transition ${
                          bgTheme === 'dark' 
                            ? 'bg-white/[0.03] border-white/10 text-white focus:border-indigo-500' 
                            : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
                        }`}
                      />
                    </div>
                    {isRegistering && (
                      <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1">{t.confirmPassword}</label>
                        <input 
                          type="password" 
                          placeholder={t.confirmPassword + "..."} 
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleUserAuth()}
                          className={`w-full p-4 border rounded-xl outline-none transition ${
                            bgTheme === 'dark' 
                              ? 'bg-white/[0.03] border-white/10 text-white focus:border-indigo-500' 
                              : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
                          }`}
                        />
                      </div>
                    )}
                    {isRegistering && (
                      <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1">{t.sessionDuration}</label>
                        <select
                          value={sessionDays}
                          onChange={(e) => setSessionDays(parseInt(e.target.value))}
                          className={`w-full p-4 border rounded-xl outline-none transition ${
                            bgTheme === 'dark' 
                              ? 'bg-white/[0.03] border-white/10 text-white focus:border-indigo-500' 
                              : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-indigo-500'
                          }`}
                        >
                          {[1,2,3,4,5,6,7].map(day => (
                            <option key={day} value={day}>{day}</option>
                          ))}
                        </select>
                      </div>
                    )}
                    {isRegistering && (
                      <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1">{t.uploadAvatar}</label>
                        <div className="flex items-center gap-3">
                          <div className={`w-12 h-12 rounded-full overflow-hidden flex items-center justify-center text-white text-lg font-black ${bgTheme === 'dark' ? 'bg-white/10' : 'bg-slate-200'}`}>
                            {avatarDataUrl ? (
                              <img src={avatarDataUrl} alt="avatar" className="w-full h-full object-cover" />
                            ) : (
                              <span>{(username.trim()[0] || '?').toUpperCase()}</span>
                            )}
                          </div>
                          <div className="flex flex-col gap-2">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleAvatarUpload}
                              className="hidden"
                              id="avatar-upload"
                            />
                            <label
                              htmlFor="avatar-upload"
                              className={`px-3 py-2 rounded-lg text-xs font-bold cursor-pointer transition ${
                                bgTheme === 'dark' 
                                  ? 'bg-white/5 text-white hover:bg-white/10' 
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {t.uploadAvatar}
                            </label>
                            <button
                              type="button"
                              onClick={() => setAvatarDataUrl(null)}
                              className="text-xs text-slate-400 hover:text-slate-200 transition"
                            >
                              {t.skip}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2">
                        <input 
                          type="checkbox" 
                          id="rememberMe"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded border-white/10 bg-white/5 text-indigo-600 focus:ring-indigo-500"
                        />
                        <label htmlFor="rememberMe" className="text-sm text-slate-500 cursor-pointer select-none">{t.rememberMe}</label>
                      </div>
                      <button 
                        onClick={() => setIsRegistering(!isRegistering)}
                        className="text-sm text-indigo-400 hover:text-indigo-300 transition"
                      >
                        {isRegistering ? (language === 'zh' ? '已有账号？登录' : 'Login') : (language === 'zh' ? '没有账号？注册' : 'Register')}
                      </button>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setShowUserLogin(false)}
                      className={`flex-1 py-4 rounded-xl font-bold transition ${
                        bgTheme === 'dark' 
                          ? 'bg-white/5 text-white hover:bg-white/10' 
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {t.back}
                    </button>
                    <button 
                      onClick={handleUserAuth}
                      className="flex-[2] py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition shadow-lg shadow-indigo-500/20"
                    >
                      {isRegistering ? t.register : t.login}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <p className="text-slate-500 text-xs">
              Powered by PixelBead Planner v1.0
            </p>
          </div>
        </div>
      )}

      {/* 试用倒计时浮窗 */}
      {isTrialActive && !isVip && (
        <div className={`fixed top-6 left-1/2 -translate-x-1/2 z-[100] backdrop-blur-xl shadow-2xl border rounded-full px-6 py-2.5 flex items-center gap-4 animate-in slide-in-from-top-10 duration-500 hover:scale-105 transition-all ${
          bgTheme === 'dark' ? 'bg-[#1a1a1e]/90 border-white/10' : 'bg-white/90 border-slate-200'
        }`}>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-indigo-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(99,102,241,0.6)]" />
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{t.trialMode}</span>
          </div>
          <div className="h-4 w-px bg-white/10" />
          <span className={`text-sm font-black flex items-center gap-2 ${bgTheme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            {t.remaining}: <span className="text-indigo-400 font-mono text-base tracking-wider">{formatTime(trialTimeLeft)}</span>
          </span>
        </div>
      )}

      {/* Sidebar - Tools & Palettes */}
      <aside 
        style={{ width: sidebarWidth }}
        className={`border-r flex flex-col shadow-2xl z-20 relative transition-[width] duration-75 ease-out ${
          bgTheme === 'dark' ? 'bg-[#0a0a0c] border-white/5' : 'bg-white border-slate-200'
        }`}
      >
        <div className={`p-6 border-b transition-colors ${
          bgTheme === 'dark' ? 'border-white/5 bg-[#0d0d0f]/50' : 'border-slate-100 bg-slate-50/30'
        }`}>
          <h1 className={`text-2xl font-black flex items-center gap-2 tracking-tight ${bgTheme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
            <span className="text-indigo-500">◈</span> {t.title}
            {isVip && (
              <span className="px-2 py-0.5 bg-gradient-to-r from-amber-400 to-orange-500 text-[10px] text-white rounded-md shadow-sm animate-pulse font-bold">
                PRO
              </span>
            )}
          </h1>
          <p className="text-[10px] text-slate-500 mt-1 font-bold uppercase tracking-[0.2em]">{t.subtitle}</p>
        </div>

        {/* 侧边栏拉伸柄 */}
        <div 
          onMouseDown={startResizing}
          className="absolute top-0 -right-1 w-2 h-full cursor-col-resize hover:bg-indigo-500/30 transition-colors z-30"
        />

        <div className="flex-1 overflow-y-auto p-4 space-y-8 custom-scroll">
          {/* Grid Settings */}
          <section className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] flex items-center justify-between">
              {t.canvasSettings}
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold lowercase text-slate-600">{t.showLabels}</span>
                <button 
                  onClick={() => setShowLabels(!showLabels)}
                  className={`w-8 h-4 rounded-full transition-all relative ${showLabels ? 'bg-indigo-600' : 'bg-slate-400/20'}`}
                >
                  <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${showLabels ? 'left-4.5' : 'left-0.5'}`} />
                </button>
              </div>
            </h3>
            
            <div className={`p-4 rounded-2xl border space-y-4 ${
              bgTheme === 'dark' ? 'bg-white/[0.03] border-white/5' : 'bg-slate-50 border-slate-100'
            }`}>
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-center">
                  <label className="text-xs font-bold text-slate-400">{t.size}: {gridSize}x{gridSize}</label>
                </div>
                <input 
                  type="range" min="8" max="48" step="4" 
                  value={gridSize} 
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    const size = parseInt(e.target.value);
                    setGridSize(size);
                    setGridWidth(size);
                    setGridHeight(size);
                    setGrid(Array(size).fill(null).map(() => 
                      Array(size).fill(null).map(() => ({ beadId: null }))
                    ));
                  }}
                  className="w-full h-1.5 bg-indigo-200 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button 
                  onClick={() => {
                    setEraserMode(!eraserMode);
                    setIsTweezerActive(false);
                  }}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border transition-all font-bold text-xs ${
                    eraserMode 
                      ? 'bg-red-500/20 border-red-500/50 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.1)]' 
                      : (bgTheme === 'dark' ? 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')
                  }`}
                >
                  <span>{eraserMode ? '✏️' : '🧽'}</span>
                  {eraserMode ? t.pencil : t.eraser}
                </button>
                <button 
                  onClick={() => {
                    setIsTweezerActive(!isTweezerActive);
                    setEraserMode(false);
                    if (!isTweezerActive) setIsProductionMode(true);
                  }}
                  className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border transition-all font-bold text-xs ${
                    isTweezerActive 
                      ? 'bg-indigo-500/20 border-indigo-500/50 text-indigo-400 shadow-[0_0_15px_rgba(99,102,241,0.1)]' 
                      : (bgTheme === 'dark' ? 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')
                  }`}
                >
                  <span>{isTweezerActive ? '✏️' : '✂️'}</span>
                  {t.tweezer}
                </button>
                <button 
                  onClick={clearGrid}
                  className={`px-3 py-2.5 rounded-xl border font-bold text-xs transition-all ${
                    bgTheme === 'dark' 
                      ? 'border-white/5 bg-white/5 text-slate-400 hover:bg-red-500/10 hover:text-red-400' 
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-red-50 hover:text-red-500 hover:border-red-200'
                  }`}
                >
                  {t.clearGrid}
                </button>
              </div>
            </div>
          </section>

          {/* Color Selection */}
          <section className="space-y-4">
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em]">{t.searchColor}</h3>
            <div className="relative group">
              <input 
                type="text" 
                placeholder={t.searchPlaceholder}
                value={searchQuery}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
                className={`w-full p-3.5 pl-10 rounded-2xl border outline-none transition-all ${
                  bgTheme === 'dark' 
                    ? 'border-white/5 bg-white/[0.03] text-white focus:ring-2 focus:ring-indigo-500/50' 
                    : 'border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-indigo-500/20'
                }`}
              />
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-500 transition-colors">🔍</span>
            </div>
            
            <div className="grid grid-cols-2 gap-2 max-h-[400px] overflow-y-auto pr-2 custom-scroll">
              {filteredBeads.map(bead => (
                <button
                  key={bead.id}
                  onClick={() => { setSelectedColor(bead); setEraserMode(false); }}
                  className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all ${
                    selectedColor?.id === bead.id 
                      ? 'border-indigo-500 bg-indigo-500/10 shadow-[0_0_20px_rgba(99,102,241,0.1)]' 
                      : (bgTheme === 'dark' ? 'border-white/5 bg-white/[0.02] hover:bg-white/[0.05]' : 'border-slate-200 bg-white hover:bg-slate-50')
                  }`}
                >
                  <div 
                    className="w-7 h-7 rounded-full shadow-lg border border-white/10 flex-shrink-0 relative overflow-hidden" 
                    style={{ backgroundColor: bead.hex }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent" />
                    {selectedColor?.id === bead.id && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <div className="w-1.5 h-1.5 bg-white rounded-full shadow-sm animate-pulse" />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col items-start min-w-0">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {showLabels && (
                        <span className={`text-[11px] font-black truncate leading-none ${selectedColor?.id === bead.id ? 'text-indigo-400' : (bgTheme === 'dark' ? 'text-slate-200' : 'text-slate-700')}`}>
                          {bead.id}
                        </span>
                      )}
                      {bead.mardId && bead.mardId !== '-' && (
                        <span className="text-[8px] font-black text-indigo-300 bg-indigo-500/20 px-1 rounded-[4px] leading-tight">
                          {bead.mardId}
                        </span>
                      )}
                    </div>
                    <span className="text-[9px] text-slate-500 truncate font-medium leading-tight mt-0.5">
                      {bead.name === bead.id ? t.standardColor : bead.name}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Series Colors */}
          {selectedColor && (
            <section className={`p-4 rounded-2xl border ${
              bgTheme === 'dark' ? 'bg-white/[0.03] border-white/5' : 'bg-slate-50 border-slate-100'
            }`}>
              <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] mb-3">{t.seriesRecommend}: {selectedColor.series}</h3>
              <div className="flex flex-wrap gap-2">
                {seriesColors.map(bead => (
                  <button
                    key={bead.id}
                    onClick={() => setSelectedColor(bead)}
                    className={`w-7 h-7 rounded-full border border-white/10 shadow-md transition-all hover:scale-110 hover:rotate-12 active:scale-95 ${selectedColor.id === bead.id ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-[#0a0a0c]' : ''}`}
                    style={{ backgroundColor: bead.hex }}
                    title={`${bead.id} ${bead.name}`}
                  />
                ))}
              </div>
            </section>
          )}

          {/* AI Pattern Generation */}
          <section className={`pt-4 border-t space-y-4 ${bgTheme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] flex items-center gap-2">
              <span className="text-purple-500">✨</span> {t.aiCreative}
            </h3>
            <div className="relative">
              <textarea 
                value={aiPrompt}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setAiPrompt(e.target.value)}
                placeholder={t.aiPlaceholder}
                className={`w-full h-24 p-4 text-sm rounded-2xl border outline-none resize-none transition-all ${
                  bgTheme === 'dark' 
                    ? 'border-white/5 bg-white/[0.03] text-white focus:ring-2 focus:ring-purple-500/50 placeholder:text-slate-600' 
                    : 'border-slate-200 bg-slate-50 text-slate-900 focus:ring-2 focus:ring-purple-500/20 placeholder:text-slate-400'
                }`}
              />
              <div className="absolute bottom-3 right-3 flex gap-2">
                <button
                  onClick={handleAIGenerate}
                  disabled={isGenerating || !aiPrompt}
                  className={`px-4 py-2 rounded-xl font-bold text-xs text-white transition-all shadow-lg flex items-center gap-2 ${isGenerating ? 'bg-slate-800 cursor-not-allowed' : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:scale-105 active:scale-95'}`}
                >
                  {isGenerating ? (
                    <div className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : t.generate}
                </button>
              </div>
            </div>
          </section>

          {/* Image to Bead */}
          <section className={`pt-4 border-t space-y-4 ${bgTheme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
            <h3 className="text-[10px] font-black text-slate-500 uppercase tracking-[0.15em] flex items-center gap-2">
              <span className="text-indigo-500">📸</span> 图片转拼豆
            </h3>
            
            <div className={`p-4 rounded-2xl border space-y-4 ${
              bgTheme === 'dark' ? 'bg-white/[0.03] border-white/5' : 'bg-slate-50 border-slate-100'
            }`}>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">{t.density}</label>
                  <input 
                    type="number" 
                    value={imageParams.width}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setImageParams(prev => ({ ...prev, width: parseInt(e.target.value) || 100 }))}
                    className={`w-full px-3 py-2 text-xs border rounded-xl outline-none ${
                      bgTheme === 'dark' ? 'border-white/5 bg-white/5 text-white' : 'border-slate-200 bg-white text-slate-900'
                    }`}
                    min="10" max="300"
                  />
                  <input
                    type="range"
                    min={10}
                    max={300}
                    step={1}
                    value={imageParams.width}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setImageParams(prev => ({ ...prev, width: parseInt(e.target.value) || 100 }))}
                    className="w-full"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">{t.threshold}</label>
                  <input 
                    type="number" 
                    value={imageParams.threshold}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setImageParams(prev => ({ ...prev, threshold: parseInt(e.target.value) || 0 }))}
                    className={`w-full px-3 py-2 text-xs border rounded-xl outline-none ${
                      bgTheme === 'dark' ? 'border-white/5 bg-white/5 text-white' : 'border-slate-200 bg-white text-slate-900'
                    }`}
                    min="0" max="100"
                  />
                </div>
              </div>

              <div className="relative">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={isProcessingImage}
                  className="hidden"
                  id="image-upload"
                />
                <label
                  htmlFor="image-upload"
                  className={`w-full py-6 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 cursor-pointer transition-all ${
                    bgTheme === 'dark' 
                      ? 'border-white/10 hover:border-indigo-500/50 hover:bg-indigo-500/5' 
                      : 'border-slate-200 hover:border-indigo-500/50 hover:bg-indigo-50/50'
                  } ${isProcessingImage ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isProcessingImage ? (
                    <div className="w-6 h-6 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                  ) : (
                    <>
                      <span className="text-2xl">📤</span>
                      <span className="text-[10px] text-slate-400 font-black uppercase tracking-widest">{t.uploadAndPixel}</span>
                    </>
                  )}
                </label>
              </div>
            </div>
          </section>
        </div>
        
        <div className="p-4 bg-[#0d0d0f] text-[9px] text-slate-600 text-center font-bold uppercase tracking-[0.2em] border-t border-white/5">
          &copy; 2024 Pixel Planner Studio
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header/Controls */}
        <header className={`h-16 border-b px-6 flex items-center justify-between transition-colors ${
          bgTheme === 'dark' ? 'bg-[#0a0a0c] border-white/5' : 'bg-white border-slate-200'
        }`}>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded-full shadow-inner border border-slate-200" style={{ backgroundColor: selectedColor?.hex || '#ccc' }} />
              <span className={`text-sm font-semibold ${bgTheme === 'dark' ? 'text-slate-300' : 'text-slate-700'}`}>
                {eraserMode ? t.eraser : (
                  <>
                    {t.selectedColor}: {selectedColor?.id}
                    {selectedColor?.mardId && selectedColor.mardId !== '-' && (
                      <span className="ml-1.5 px-1.5 py-0.5 bg-indigo-500/10 text-indigo-400 text-[10px] rounded-md border border-indigo-500/20 font-bold">
                        MARD: {selectedColor.mardId}
                      </span>
                    )}
                    <span className="ml-2 text-slate-500 font-normal">{selectedColor?.name === selectedColor?.id ? t.standardColor : selectedColor?.name}</span>
                  </>
                )}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            {isVip && (
              <div className="px-4 py-2 bg-green-500/10 text-green-500 rounded-lg text-sm font-bold border border-green-500/20 flex items-center gap-2">
                <span>✅</span> {t.activePro}
              </div>
            )}
            <button 
              onClick={exportAsImage}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 transition shadow-sm"
            >
              {t.export}
            </button>

            {/* 设置按钮及下拉菜单 */}
            <div className="relative">
              <button 
                onClick={() => setIsSettingsOpen(!isSettingsOpen)}
                className={`p-2 rounded-lg border transition shadow-sm flex items-center gap-2 ${
                  isSettingsOpen 
                    ? (bgTheme === 'dark' ? 'bg-white/10 border-white/20' : 'bg-slate-100 border-slate-300') 
                    : (bgTheme === 'dark' ? 'bg-white/5 border-white/10 text-slate-400 hover:bg-white/10' : 'bg-white border-slate-200 hover:bg-slate-50 text-slate-600')
                }`}
                title={t.settings}
              >
                <span className="text-lg">⚙️</span>
              </button>

              {isSettingsOpen && (
                <div className={`absolute right-0 mt-2 w-48 rounded-xl shadow-2xl border py-2 z-[150] animate-in fade-in slide-in-from-top-2 duration-200 ${
                  bgTheme === 'dark' ? 'bg-[#1a1a1e] border-white/10' : 'bg-white border-slate-100'
                }`}>
                  <div className={`px-4 py-2 border-b mb-1 ${bgTheme === 'dark' ? 'border-white/5' : 'border-slate-50'}`}>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{t.settings}</p>
                    {currentUser && (
                      <div className="flex items-center gap-2 mt-1">
                        <div className={`w-6 h-6 rounded-full overflow-hidden flex items-center justify-center text-[10px] font-black ${bgTheme === 'dark' ? 'bg-white/10' : 'bg-slate-200'}`}>
                          {currentAvatar ? (
                            <img src={currentAvatar} alt="avatar" className="w-full h-full object-cover" />
                          ) : (
                            <span>{(currentUser.trim()[0] || '?').toUpperCase()}</span>
                          )}
                        </div>
                        <p className={`text-xs truncate font-medium ${bgTheme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>
                          {currentUser}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="px-2 py-1 space-y-1">
                    <div className={`flex items-center justify-between px-2 py-1.5 rounded-lg transition-colors ${bgTheme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-slate-50'}`}>
                      <span className={`text-xs font-medium ${bgTheme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>{language === 'zh' ? '语言' : 'Language'}</span>
                      <button 
                        onClick={() => setLanguage(language === 'zh' ? 'en' : 'zh')}
                        className={`text-[10px] font-bold px-2 py-1 rounded border transition-all ${
                          bgTheme === 'dark' ? 'border-white/10 bg-white/5 text-indigo-400 hover:bg-white/10' : 'border-slate-200 bg-white text-indigo-600 hover:bg-slate-50'
                        }`}
                      >
                        {language === 'zh' ? 'English' : '中文'}
                      </button>
                    </div>

                    <div className={`flex items-center justify-between px-2 py-1.5 rounded-lg transition-colors ${bgTheme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-slate-50'}`}>
                      <span className={`text-xs font-medium ${bgTheme === 'dark' ? 'text-slate-400' : 'text-slate-600'}`}>{language === 'zh' ? '主题' : 'Theme'}</span>
                      <button 
                        onClick={() => setBgTheme(bgTheme === 'dark' ? 'light' : 'dark')}
                        className={`text-[10px] font-bold px-2 py-1 rounded border transition-all ${
                          bgTheme === 'dark' ? 'border-white/10 bg-white/5 text-amber-400 hover:bg-white/10' : 'border-slate-200 bg-white text-amber-600 hover:bg-slate-50'
                        }`}
                      >
                        {bgTheme === 'dark' ? (language === 'zh' ? '浅色' : 'Light') : (language === 'zh' ? '深色' : 'Dark')}
                      </button>
                    </div>
                  </div>
                  
                  <div className={`mx-2 my-1 border-t ${bgTheme === 'dark' ? 'border-white/5' : 'border-slate-50'}`} />
                  
                  <button 
                    onClick={() => {
                      handleLogout();
                      setIsSettingsOpen(false);
                    }}
                    className="w-full text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-500/10 transition-colors flex items-center gap-2 font-medium"
                  >
                    <span>🚪</span> {t.logout}
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Grid Canvas Area */}
        <div className={`flex-1 flex flex-col items-center p-8 overflow-auto bead-grid relative transition-colors ${
          bgTheme === 'dark' 
            ? 'bg-[#0a0a0c] bg-[radial-gradient(#ffffff08_1px,transparent_1px)] [background-size:20px_20px]' 
            : 'bg-[#f8fafc] bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px]'
        }`}>
          
          {/* 去除杂色与统计 - 只有在网格有数据时显示 */}
          {beadStats.length > 0 && (
            <div className={`w-full max-w-2xl rounded-xl shadow-sm border mb-8 overflow-hidden ${
              bgTheme === 'dark' ? 'bg-[#121214] border-white/5' : 'bg-white border-slate-200'
            }`}>
              <div className={`p-4 border-b flex justify-between items-center ${
                bgTheme === 'dark' ? 'border-white/5 bg-white/[0.02]' : 'border-slate-100 bg-slate-50/50'
              }`}>
                <div>
                  <h3 className={`text-base font-bold ${bgTheme === 'dark' ? 'text-white' : 'text-slate-800'}`}>{t.removeNoise}</h3>
                  <p className="text-[10px] text-slate-400">{t.removeNoiseDesc} {t.total}: {totalBeads} {t.beads}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded-full">{t.total}: {beadStats.length} {t.colors}</span>
                </div>
              </div>
              <div className="max-h-48 overflow-y-auto p-2 custom-scroll">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {beadStats.map(({ id, count, bead }) => (
                    <div 
                      key={id}
                      onClick={() => toggleExcludeBead(id)}
                      className={`flex items-center justify-between p-2 rounded-lg border transition cursor-pointer group ${
                        excludedBeadIds.has(id) 
                          ? (bgTheme === 'dark' ? 'bg-white/[0.02] border-white/5 opacity-40' : 'bg-slate-50 border-slate-100 opacity-40') 
                          : (bgTheme === 'dark' ? 'bg-white/[0.05] border-white/10 hover:border-indigo-500/50' : 'bg-white border-slate-200 hover:border-indigo-400 shadow-sm')
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded shadow-sm" style={{ backgroundColor: bead?.hex }} />
                        <div className="flex flex-col">
                          <span className={`text-xs font-bold ${excludedBeadIds.has(id) ? 'line-through text-slate-500' : (bgTheme === 'dark' ? 'text-slate-300' : 'text-slate-700')}`}>
                            {id}
                          </span>
                          {bead?.mardId && bead.mardId !== '-' && (
                            <span className="text-[8px] font-bold text-indigo-400 leading-none">
                              {bead.mardId}
                            </span>
                          )}
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-500 group-hover:text-indigo-400 font-medium">{count} {t.beads}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 操作按钮 */}
          {beadStats.length > 0 && (
            <div className="flex flex-col gap-3 w-full max-w-2xl mb-8">
              <button className="w-full py-3.5 bg-indigo-600 text-white rounded-xl font-bold shadow-lg shadow-indigo-500/20 hover:bg-indigo-700 transition flex items-center justify-center gap-2">
                <span>✏️</span> {t.manualEdit}
              </button>
              <button 
                onClick={exportAsImage}
                className="w-full py-3.5 bg-emerald-500 text-white rounded-xl font-bold shadow-lg shadow-emerald-500/20 hover:bg-emerald-600 transition flex items-center justify-center gap-2"
              >
                <span>📥</span> {t.downloadPattern}
              </button>
            </div>
          )}

          <div className="text-center mb-6">
            <h2 className={`text-2xl font-black tracking-tight ${bgTheme === 'dark' ? 'text-white' : 'text-slate-800'}`}>{t.preview}</h2>
            <p className="text-sm text-slate-500 mt-1 max-w-lg mx-auto">{t.pixelArtIntro}</p>
          </div>

          {/* AI Generating Overlay */}
          {isGenerating && (
            <div className="absolute inset-0 z-50 bg-black/40 backdrop-blur-[2px] flex items-center justify-center transition-all duration-300">
              <div className={`p-6 rounded-2xl shadow-2xl border flex flex-col items-center gap-4 ${
                bgTheme === 'dark' ? 'bg-[#1a1a1e] border-white/10' : 'bg-white border-slate-200'
              }`}>
                <div className="w-12 h-12 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
                <div className="text-center">
                  <p className={`font-bold ${bgTheme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{t.generating}...</p>
                  <p className="text-xs text-slate-500 mt-1">{t.aiPlaceholder}</p>
                </div>
              </div>
            </div>
          )}

          <div 
            className={`grid border gap-0 shadow-2xl mb-12 relative transition-colors ${
              bgTheme === 'dark' ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-white'
            }`} 
            onMouseDown={() => setIsDrawing(true)}
            onMouseUp={() => setIsDrawing(false)}
            onMouseLeave={() => {
              setIsDrawing(false);
              setHoveredCellInfo(null);
            }}
            style={{ 
              gridTemplateColumns: `repeat(${gridWidth}, ${cellSize}px)`,
              gridTemplateRows: `repeat(${gridHeight}, ${cellSize}px)`,
              width: 'fit-content',
              height: 'fit-content',
            }}
          >
            {grid.map((row: GridCell[], rIdx: number) => (
              row.map((cell: GridCell, cIdx: number) => (
                <PixelCell
                    key={`${rIdx}-${cIdx}`}
                    cell={cell}
                    rIdx={rIdx}
                    cIdx={cIdx}
                    cellSize={cellSize}
                    showLabels={showLabels}
                    bgTheme={bgTheme}
                    onMouseDown={handleCellClick}
                    onMouseEnter={handleMouseEnter}
                  />
              ))
            ))}
          </div>
        </div>

        {/* 全局单例 Tooltip */}
        {hoveredCellInfo && (
          <div 
            className={`fixed z-[100] flex items-center gap-2 px-3 py-2 rounded-xl shadow-2xl border whitespace-nowrap pointer-events-none animate-in fade-in zoom-in duration-100 ${
              bgTheme === 'dark' ? 'bg-[#1a1a1e] text-white border-white/10' : 'bg-white text-slate-900 border-slate-200'
            }`}
            style={{ 
              left: `${hoveredCellInfo.x}px`, 
              top: `${hoveredCellInfo.y}px`,
              transform: 'translate(-50%, -130%)'
            }}
          >
            <div className="w-4 h-4 rounded-full border border-white/20 shadow-inner" style={{ backgroundColor: hoveredCellInfo.hex }} />
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black leading-none">{hoveredCellInfo.beadId}</span>
                {hoveredCellInfo.mardId && hoveredCellInfo.mardId !== '-' && (
                  <span className="text-[10px] font-bold text-indigo-400 leading-none">
                    ({hoveredCellInfo.mardId})
                  </span>
                )}
              </div>
              <span className="text-[10px] text-slate-500 mt-0.5">{hoveredCellInfo.name === hoveredCellInfo.beadId ? t.standardColor : hoveredCellInfo.name}</span>
            </div>
            <div className={`absolute top-full left-1/2 -translate-x-1/2 -mt-0.5 border-[6px] border-transparent ${
              bgTheme === 'dark' ? 'border-t-[#1a1a1e]' : 'border-t-white'
            }`} />
          </div>
        )}
      </main>

      {/* Stats Floating Panel */}
      <div className={`fixed bottom-6 right-6 backdrop-blur-xl rounded-2xl border shadow-2xl z-30 transition-all duration-300 ${isStatsExpanded ? 'w-72' : 'w-48 overflow-hidden'} ${
        bgTheme === 'dark' ? 'bg-[#1a1a1e]/90 border-white/10' : 'bg-white/90 border-slate-200'
      }`}>
        <div 
          onClick={() => setIsStatsExpanded(!isStatsExpanded)}
          className={`p-4 flex items-center justify-between cursor-pointer transition ${
            bgTheme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-slate-50'
          }`}
        >
          <h4 className="text-xs font-black text-slate-400 uppercase flex items-center gap-2 tracking-widest">
            {t.inventory} <span className="text-[10px] font-bold text-slate-600">INVENTORY</span>
          </h4>
          <span className={`text-slate-500 text-[10px] transition-transform duration-300 ${isStatsExpanded ? 'rotate-180' : ''}`}>
            ▲
          </span>
        </div>
        
        {isStatsExpanded && (
          <div className={`px-5 pb-5 space-y-2 max-h-[60vh] overflow-y-auto animate-in fade-in slide-in-from-bottom-2 ${
            bgTheme === 'dark' ? 'custom-scroll-dark' : 'custom-scroll'
          }`}>
            {Object.entries(
              grid.flat().reduce((acc: Record<string, number>, cell: GridCell) => {
                if (cell.beadId) acc[cell.beadId] = (acc[cell.beadId] || 0) + 1;
                return acc;
              }, {} as Record<string, number>)
            ).sort((a, b) => (b[1] as number) - (a[1] as number)).map(([id, count]) => {
              const bead = BEAD_LIBRARY.find(b => b.id === id);
              return (
                <div key={id} className={`flex items-center justify-between group p-1.5 rounded-lg transition-colors ${
                  bgTheme === 'dark' ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full shadow-inner border border-white/10" style={{ backgroundColor: bead?.hex }} />
                    <div className="flex flex-col">
                      <div className="flex items-center gap-1.5">
                        <span className={`text-xs font-black ${bgTheme === 'dark' ? 'text-white' : 'text-slate-900'}`}>{id}</span>
                        {bead?.mardId && bead.mardId !== '-' && (
                          <span className="text-[9px] font-bold text-indigo-400">{bead.mardId}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[11px] font-bold text-slate-400 group-hover:text-indigo-400 transition-colors">{count}{t.beads}</span>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleExcludeBead(id);
                      }}
                      className={`text-[10px] p-1 rounded-md transition-all ${
                        excludedBeadIds.has(id) 
                          ? 'bg-red-500/20 text-red-400' 
                          : (bgTheme === 'dark' ? 'text-slate-600 hover:bg-white/10 hover:text-white' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600')
                      }`}
                      title={excludedBeadIds.has(id) ? t.back : t.removeNoise}
                    >
                      {excludedBeadIds.has(id) ? '✕' : '👁'}
                    </button>
                  </div>
                </div>
              );
            })}
            {grid.flat().filter(c => c.beadId).length === 0 && (
              <p className="text-xs text-slate-500 italic py-8 text-center">{t.searchPlaceholder}</p>
            )}
            <div className={`mt-4 pt-4 border-t flex justify-between items-center ${bgTheme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
               <span className="text-slate-500 text-[10px] font-black uppercase tracking-widest">{t.total} {t.beads}</span>
               <span className="text-white bg-indigo-600 px-3 py-1 rounded-lg text-xs font-black shadow-lg shadow-indigo-500/20">
                 {grid.flat().filter(c => c.beadId).length}
               </span>
            </div>
          </div>
        )}
      </div>

      {/* 真实支付弹窗 */}
    </div>
  );
};

export default App;
