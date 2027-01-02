const DATA_VERSION = '11';

const ENGINE_FALLBACK = {
    baidu: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M5 4h14v3l-5 2v3l5 2v3H5v-3l5-2V9L5 7z"/></svg>`,
    bing: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h4v4H8z" fill="#fff"/><path d="M12 8h4v4h-4z" fill="#fff" opacity=".7"/><path d="M8 12h4v4H8z" fill="#fff" opacity=".5"/><path d="M12 12h4v4h-4z" fill="#fff" opacity=".3"/></svg>`,
    sogou: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="8"/><path d="M9 9h2v6H9zM13 9h2v6h-2z" fill="#fff"/></svg>`,
    '360': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="8"/><path d="M10 8h4v2h-4zM9 11h6v2H9zM10 14h4v2h-4z" fill="#fff"/></svg>`,
};

const SEARCH_ENGINES = [
    { name: '百度', key: 'baidu', url: 'https://www.baidu.com/s?wd={query}', icon: './images/logos/baidu.webp', color: '#f0f0f0', fallbackKey: 'baidu' },
    { name: '必应', key: 'bing', url: 'https://www.bing.com/search?q={query}', icon: './images/logos/bing.webp', color: '#dff1ff', fallbackKey: 'bing' },
    { name: '搜狗', key: 'sogou', url: 'https://www.sogou.com/web?query={query}', icon: './images/logos/sogou.svg', color: '#ffffff', fallbackKey: 'sogou' },
    { name: '360', key: '360', url: 'https://www.so.com/s?q={query}', icon: './images/logos/360.webp', color: '#ffffff', fallbackKey: '360' },
];

const PRESET_ICONS = [
    { icon: 'fas fa-globe', label: '地球' },
    { icon: 'fas fa-star', label: '星星' },
    { icon: 'fas fa-heart', label: '爱心' },
    { icon: 'fas fa-bookmark', label: '书签' },
    { icon: 'fas fa-flag', label: '旗帜' },
    { icon: 'fas fa-film', label: '电影' },
    { icon: 'fas fa-music', label: '音乐' },
    { icon: 'fas fa-play', label: '播放' },
    { icon: 'fas fa-video', label: '视频' },
    { icon: 'fas fa-camera', label: '相机' },
    { icon: 'fas fa-headphones', label: '耳机' },
    { icon: 'fas fa-tv', label: '电视' },
    { icon: 'fas fa-microphone', label: '麦克风' },
    { icon: 'fas fa-file-word', label: '文档' },
    { icon: 'fas fa-file-excel', label: '表格' },
    { icon: 'fas fa-file-powerpoint', label: '演示' },
    { icon: 'fas fa-cloud', label: '云盘' },
    { icon: 'fas fa-database', label: '数据库' },
    { icon: 'fas fa-calculator', label: '计算器' },
    { icon: 'fas fa-calendar', label: '日历' },
    { icon: 'fas fa-clock', label: '时钟' },
    { icon: 'fas fa-envelope', label: '邮件' },
    { icon: 'fas fa-print', label: '打印' },
    { icon: 'fas fa-comments', label: '聊天' },
    { icon: 'fas fa-users', label: '群组' },
    { icon: 'fas fa-user', label: '用户' },
    { icon: 'fas fa-share-alt', label: '分享' },
    { icon: 'fas fa-bullhorn', label: '公告' },
    { icon: 'fas fa-shopping-cart', label: '购物车' },
    { icon: 'fas fa-store', label: '商店' },
    { icon: 'fas fa-tag', label: '标签' },
    { icon: 'fas fa-credit-card', label: '支付' },
    { icon: 'fas fa-book', label: '书籍' },
    { icon: 'fas fa-graduation-cap', label: '毕业帽' },
    { icon: 'fas fa-pencil-alt', label: '铅笔' },
    { icon: 'fas fa-school', label: '学校' },
    { icon: 'fas fa-code', label: '代码' },
    { icon: 'fas fa-terminal', label: '终端' },
    { icon: 'fas fa-bug', label: '调试' },
    { icon: 'fas fa-laptop-code', label: '编程' },
    { icon: 'fas fa-server', label: '服务器' },
    { icon: 'fa-brands fa-github', label: 'GitHub' },
    { icon: 'fas fa-gamepad', label: '手柄' },
    { icon: 'fas fa-dice', label: '骰子' },
    { icon: 'fas fa-puzzle-piece', label: '拼图' },
    { icon: 'fas fa-trophy', label: '奖杯' },
    { icon: 'fas fa-palette', label: '调色板' },
    { icon: 'fas fa-pen-ruler', label: '设计' },
    { icon: 'fas fa-image', label: '图片' },
    { icon: 'fas fa-home', label: '首页' },
    { icon: 'fas fa-cog', label: '设置' },
    { icon: 'fas fa-bell', label: '通知' },
    { icon: 'fas fa-lock', label: '安全' },
    { icon: 'fas fa-key', label: '密钥' },
    { icon: 'fas fa-map', label: '地图' },
    { icon: 'fas fa-plane', label: '出行' },
    { icon: 'fas fa-utensils', label: '美食' },
    { icon: 'fas fa-dumbbell', label: '健身' },
    { icon: 'fas fa-medkit', label: '医疗' },
    { icon: 'fas fa-car', label: '汽车' },
    { icon: 'fas fa-tree', label: '自然' },
];

const PRESET_CATEGORIES = ['工具', 'AI', '影音', '社交', '阅读', '购物', '学习', '生活', '开发', '游戏'];

const COLOR_PALETTE = [
    { hex: '#FFFFFF', name: '白' },
    { hex: '#A0AEC0', name: '灰' },
    { hex: '#718096', name: '深灰' },
    { hex: '#2D3748', name: '墨黑' },
    { hex: '#000000', name: '纯黑' },
    { hex: '#E45369', name: '玫瑰' },
    { hex: '#DF2029', name: '正红' },
    { hex: '#FB7299', name: '粉' },
    { hex: '#FE2C55', name: '玫红' },
    { hex: '#FF9800', name: '橙' },
    { hex: '#FFC107', name: '琥珀' },
    { hex: '#6AA93F', name: '草绿' },
    { hex: '#07C160', name: '翠绿' },
    { hex: '#00BCD4', name: '青' },
    { hex: '#0084FF', name: '天蓝' },
    { hex: '#3F87E0', name: '湖蓝' },
    { hex: '#4A6DE5', name: '主题蓝' },
    { hex: '#2932E1', name: '靛蓝' },
    { hex: '#9C27B0', name: '紫' },
    { hex: '#795548', name: '棕' },
];

/* 个人作品统一走 GitHub Pages 固定入口，不写自定义域名（域名到期也不影响访问） */
const PAGES_BASE = 'https://lin060911.github.io/';

const originalWebsites = [
    // 工具
    { id:"baidu", name:"百度", url:"https://www.baidu.com", category:"工具", icon:"", image:"./images/logos/baidu.webp", color:"#e7eefd", iconColor:"#ffffff", desc:"中文搜索引擎" },
    { id:"bing", name:"必应", url:"https://www.bing.com", category:"工具", icon:"", image:"./images/logos/bing.webp", color:"#ffffff", iconColor:"#ffffff", desc:"微软搜索引擎" },
    { id:"wps", name:"WPS Office", url:"https://www.wps.cn", category:"工具", icon:"", image:"./images/logos/wps.webp", color:"#ffffff", iconColor:"#ffffff", desc:"办公文档在线协作" },
    { id:"baidu-pan", name:"百度网盘", url:"https://pan.baidu.com", category:"工具", icon:"", image:"./images/logos/baidu-pan.webp", color:"#e4f0fd", iconColor:"#ffffff", desc:"云存储与文件分享" },
    { id:"tencent-docs", name:"腾讯文档", url:"https://docs.qq.com", category:"工具", icon:"", image:"./images/logos/tencent-docs.webp", color:"#4578f6", iconColor:"#ffffff", desc:"在线文档与表格协作" },
    { id:"quark", name:"夸克", url:"https://www.quark.cn", category:"工具", icon:"", image:"./images/logos/quark.webp", color:"#ffffff", iconColor:"#ffffff", desc:"智能搜索与文件服务" },
    { id:"amap", name:"高德地图", url:"https://www.amap.com", category:"工具", icon:"", image:"./images/logos/amap.webp", color:"#cdf3e5", iconColor:"#ffffff", desc:"地图导航与路线规划" },
    { id:"12306", name:"铁路12306", url:"https://www.12306.cn", category:"工具", icon:"", image:"./images/logos/12306.webp", color:"#0eafe7", iconColor:"#ffffff", desc:"火车票查询与预订" },
    { id:"alipay", name:"支付宝", url:"https://www.alipay.com", category:"工具", icon:"", image:"./images/logos/alipay.webp", color:"#1370fd", iconColor:"#ffffff", desc:"移动支付与生活服务" },
    { id:"dingtalk", name:"钉钉", url:"https://www.dingtalk.com", category:"工具", icon:"", image:"./images/logos/dingtalk.webp", color:"#1c71ff", iconColor:"#ffffff", desc:"企业协同办公平台" },
    { id:"wecom", name:"企业微信", url:"https://work.weixin.qq.com", category:"工具", icon:"", image:"./images/logos/wecom.webp", color:"#ffffff", iconColor:"#ffffff", desc:"企业微信与客户联系" },
    { id:"feishu", name:"飞书", url:"https://www.feishu.cn", category:"工具", icon:"", image:"./images/logos/feishu.webp", color:"#ffffff", iconColor:"#3370ff", desc:"一站式协作办公平台" },
    { id:"tinypng", name:"TinyPNG", url:"https://tinypng.com", category:"工具", icon:"", image:"./images/logos/tinypng.webp", color:"#ffffff", iconColor:"#ffffff", desc:"在线无损压缩 PNG / JPG" },

    // AI
    { id:"deepseek", name:"DeepSeek", url:"https://www.deepseek.com/", category:"AI", icon:"", image:"./images/logos/deepseek.webp", color:"#ffffff", iconColor:"#ffffff", desc:"深度求索 AI 助手" },
    { id:"kimi", name:"Kimi", url:"https://www.kimi.com", category:"AI", icon:"", image:"./images/logos/kimi.webp", color:"#3e3e3e", iconColor:"#ffffff", desc:"长文本 AI 助手" },

    // 影音
    { id:"bilibili", name:"Bilibili", url:"https://www.bilibili.com", category:"影音", icon:"", image:"./images/logos/bilibili.webp", color:"#ff4f87", iconColor:"#ffffff", desc:"视频弹幕网站" },
    { id:"douyin", name:"抖音", url:"https://www.douyin.com", category:"影音", icon:"", image:"./images/logos/douyin.webp", color:"#0b0b16", iconColor:"#ffffff", desc:"短视频平台" },
    { id:"netease-music", name:"网易云音乐", url:"https://music.163.com", category:"影音", icon:"", image:"./images/logos/netease-music.svg", color:"#ffffff", iconColor:"#ffffff", desc:"在线音乐平台" },
    { id:"qqmusic", name:"QQ音乐", url:"https://y.qq.com", category:"影音", icon:"", image:"./images/logos/qqmusic.webp", color:"#fbfdfd", iconColor:"#ffffff", desc:"腾讯旗下音乐平台" },
    { id:"iqiyi", name:"爱奇艺", url:"https://www.iqiyi.com", category:"影音", icon:"", image:"./images/logos/iqiyi.webp", color:"#45a69f", iconColor:"#ffffff", desc:"综合视频平台" },
    { id:"tencent-video", name:"腾讯视频", url:"https://v.qq.com", category:"影音", icon:"", image:"./images/logos/tencent-video.webp", color:"#ffffff", iconColor:"#ffffff", desc:"腾讯旗下视频平台" },

    // 社交
    { id:"wechat", name:"微信", url:"https://wx.qq.com", category:"社交", icon:"", image:"./images/logos/wechat.webp", color:"#04d267", iconColor:"#ffffff", desc:"即时通讯应用" },
    { id:"weibo", name:"微博", url:"https://weibo.com", category:"社交", icon:"", image:"./images/logos/weibo.webp", color:"#ffe07c", iconColor:"#ffffff", desc:"社交媒体平台" },
    { id:"zhihu", name:"知乎", url:"https://www.zhihu.com", category:"社交", icon:"", image:"./images/logos/zhihu.webp", color:"#007dff", iconColor:"#ffffff", desc:"问答社区" },
    { id:"xiaohongshu", name:"小红书", url:"https://www.xiaohongshu.com", category:"社交", icon:"", image:"./images/logos/xiaohongshu.webp", color:"#ff2442", iconColor:"#ffffff", desc:"生活方式社区" },

    // 阅读
    { id:"douban", name:"豆瓣", url:"https://www.douban.com", category:"阅读", icon:"", image:"./images/logos/douban.webp", color:"#06c112", iconColor:"#ffffff", desc:"书影音评分与兴趣小组" },
    { id:"toutiao", name:"今日头条", url:"https://www.toutiao.com", category:"阅读", icon:"", image:"./images/logos/toutiao.webp", color:"#ffcfcd", iconColor:"#ffffff", desc:"新闻资讯与热点" },

    // 购物
    { id:"taobao", name:"淘宝/天猫", url:"https://www.taobao.com", category:"购物", icon:"", image:"./images/logos/taobao.svg", color:"#ffffff", iconColor:"#ffffff", desc:"网络购物平台" },

    // 学习
    { id:"icourse163", name:"中国大学MOOC", url:"https://www.icourse163.org", category:"学习", icon:"", image:"./images/logos/icourse163.webp", color:"#ffffff", iconColor:"#ffffff", desc:"名校在线课程" },
    { id:"chaoxing", name:"超星学习通", url:"https://www.chaoxing.com", category:"学习", icon:"", image:"./images/logos/chaoxing.webp", color:"#df2224", iconColor:"#ffffff", desc:"在线学习平台" },
    { id:"open163", name:"网易公开课", url:"https://open.163.com", category:"学习", icon:"", image:"./images/logos/open163.webp", color:"#d69b63", iconColor:"#ffffff", desc:"国内外名校公开课" },
    { id:"wenku", name:"百度文库", url:"https://wenku.baidu.com", category:"学习", icon:"", image:"./images/logos/wenku.webp", color:"#ffffff", iconColor:"#ffffff", desc:"文档资料与题库" },
    { id:"wanfang", name:"万方数据", url:"https://www.wanfangdata.com.cn", category:"学习", icon:"", image:"./images/logos/wanfang.webp", color:"#ffffff", iconColor:"#ffffff", desc:"学术期刊与学位论文" },
    { id:"ncpssd", name:"国家哲学社会科学文献中心", url:"https://www.ncpssd.cn", category:"学习", icon:"", image:"./images/logos/ncpssd.webp", color:"#ffffff", iconColor:"#ffffff", desc:"哲学社会科学文献资源" },

    // 生活
    { id:"ctrip", name:"携程", url:"https://www.ctrip.com", category:"生活", icon:"", image:"./images/logos/ctrip.webp", color:"#1f78eb", iconColor:"#ffffff", desc:"机票酒店与旅行预订" },
    { id:"weather", name:"中国天气网", url:"https://www.weather.com.cn", category:"生活", icon:"", image:"./images/logos/weather.webp", color:"#ffffff", iconColor:"#ffffff", desc:"全国天气预报与气象预警" },

    // 开发
    { id:"github", name:"GitHub", url:"https://github.com", category:"开发", icon:"", image:"./images/logos/github.svg", color:"#ffffff", iconColor:"#ffffff", desc:"代码托管平台" },
    { id:"mdn", name:"MDN", url:"https://developer.mozilla.org/zh-CN/", category:"开发", icon:"", image:"./images/logos/mdn.svg", color:"#ffffff", iconColor:"#ffffff", desc:"Web 开发权威文档" },
    { id:"runoob", name:"菜鸟教程", url:"https://www.runoob.com", category:"开发", icon:"", image:"./images/logos/runoob.webp", color:"#ffffff", iconColor:"#ffffff", desc:"编程基础教程" },
    { id:"juejin", name:"稀土掘金", url:"https://juejin.cn", category:"开发", icon:"", image:"./images/logos/juejin.webp", color:"#1e80ff", iconColor:"#ffffff", desc:"开发者技术社区" },
    { id:"gitee", name:"Gitee", url:"https://gitee.com", category:"开发", icon:"", image:"./images/logos/gitee.svg", color:"#ffffff", iconColor:"#ffffff", desc:"国内代码托管平台" },

    // 游戏
    { id:"steam", name:"steam", url:"https://store.steampowered.com/", category:"游戏", icon:"", image:"./images/logos/steam.svg", color:"#ffffff", iconColor:"#ffffff", desc:"蒸汽平台" },
    { id:"4399", name:"4399", url:"https://www.4399.com/", category:"游戏", icon:"", image:"./images/logos/4399.webp", color:"#74be1c", iconColor:"#ffffff", desc:"在线休闲小游戏平台" },


    { id:"demine", name:"反向扫雷", url:PAGES_BASE + "deMine/", category:"游戏", icon:"", image:"./images/bomb.webp", color:"#8fd377", iconColor:"#ffffff", desc:"逆向思维逻辑解密", personal: true, accentCard: true },
    { id:"1game", name:"来一把!", url:PAGES_BASE + "1game/", category:"游戏", icon:"", image:"./images/1game.webp", color:"#4a69e5", iconColor:"#ffffff", desc:"双人battle小游戏", personal: true },
    { id:"react-test", name:"反应测试中心", url:PAGES_BASE + "react/", category:"游戏", icon:"", image:"./images/react.webp", color:"#40e231", iconColor:"#ffffff", desc:"反应速度测试", personal: true },
    { id:"memory", name:"记忆力测试中心", url:PAGES_BASE + "memory/", category:"游戏", icon:"", image:"./images/memory.webp", color:"#d8be2b", iconColor:"#f7c948", desc:"记忆力测试挑战", personal: true },
    { id:"make24", name:"算24点", url:PAGES_BASE + "Make24/", category:"游戏", icon:"", image:"./images/make24.webp", color:"#f03e52", iconColor:"#ffffff", desc:"四则运算益智挑战", personal: true },
    { id:"color-master", name:"色彩大师", url:PAGES_BASE + "color/", category:"游戏", icon:"", image:"./images/color.webp", color:"#ffffff", iconColor:"#ffffff", desc:"色差辨别挑战", personal: true },
    { id:"danyu", name:"弹雨漫步", url:PAGES_BASE + "NS/", category:"游戏", icon:"", image:"./images/ns.webp", color:"#2d2f47", iconColor:"#ffffff", desc:"轻量化肉鸽弹幕射击", personal: true },
    { id:"tsense", name:"时间感测试", url:PAGES_BASE + "tSense/", category:"游戏", icon:"fas fa-clock", image:"", color:"#3f87e0", iconColor:"#ffffff", desc:"人体内在时钟校准", personal: true },
    { id:"bg-lab", name:"Bg-Lab", url:PAGES_BASE + "bg/", category:"工具", icon:"", image:"./images/bg.webp", color:"#0b0e17", iconColor:"#ffffff", desc:"WebGL 动态背景图鉴", personal: true },
    { id:"ui", name:"UI库", url:PAGES_BASE + "ui/", category:"工具", icon:"", image:"./images/ui.webp", color:"#1f3bd8", iconColor:"#f3eee3", desc:"UI 效果图鉴 · 实时演示与源码", personal: true },

];

const DEFAULT_PINNED_IDS = ['baidu', 'bilibili', 'deepseek', 'github'];

const originalIds = new Set(originalWebsites.map(s => s.id));

const websitesGrid = document.getElementById('websitesGrid');
const categoryTabs = document.getElementById('categoryTabs');
const searchInput = document.getElementById('searchInput');
const searchSuggestions = document.getElementById('searchSuggestions');
const quickSitesEl = document.getElementById('quickSites');
const worksShowcaseEl = document.getElementById('worksShowcase');
const worksToggle = document.getElementById('worksToggle');
const worksGridEl = document.getElementById('worksGrid');
const searchSubmitBtn = document.getElementById('searchSubmit');
const addSiteBtn = document.getElementById('addSiteBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const siteNameInput = document.getElementById('siteName');
const siteUrlInput = document.getElementById('siteUrl');
const siteCategorySelect = document.getElementById('siteCategorySelect');
const siteCategoryInput = document.getElementById('siteCategoryInput');
const siteDescInput = document.getElementById('siteDesc');
const contextMenu = document.getElementById('contextMenu');
const pinSite = document.getElementById('pinSite');
const deleteSite = document.getElementById('deleteSite');
const editSite = document.getElementById('editSite');
const toast = document.getElementById('toast');
const clearSearchBtn = document.getElementById('clearSearch');
const resetBtn = document.getElementById('resetBtn');
const customHeader = document.getElementById('customHeader');
const customBody = document.getElementById('customBody');
const iconPickerContainer = document.getElementById('iconPickerContainer');
const iconSourceSwitch = document.getElementById('iconSourceSwitch');
const faviconStatusEl = document.getElementById('faviconStatus');
const iconPickerTrigger = document.getElementById('iconPickerTrigger');
const iconPickerPanel = document.getElementById('iconPickerPanel');
const iconGrid = document.getElementById('iconGrid');
const selectedIconPreview = document.getElementById('selectedIconPreview');
const selectedIconName = document.getElementById('selectedIconName');
const iconLivePreview = document.getElementById('iconLivePreview');
const previewDesc = document.getElementById('previewDesc');
const engineDropdown = document.getElementById('engineDropdown');
const engineTrigger = document.getElementById('engineTrigger');
const engineTriggerIcon = document.getElementById('engineTriggerIcon');
const engineTriggerName = document.getElementById('engineTriggerName');
const engineMenu = document.getElementById('engineMenu');

let currentCategory = '全部';
let currentEngine = SEARCH_ENGINES[0];
let selectedIcon = null;
let iconMode = 'favicon'; // 'favicon' 使用网站自身图标，'preset' 使用预设图标
let previewFavicon = { status: 'idle', url: '' };
let faviconProbeTimer = null;
let faviconProbeSeq = 0;
let selectedIconColor = '#4a6de5';
let selectedBgColor = '#ffffff';
let editingSiteId = null;
let editingBaseIcon = '';
let suggestionIndex = -1;
let currentSite = null;

function migrateData() {
    const savedVersion = localStorage.getItem('dataVersion');
    const versionChanged = savedVersion !== DATA_VERSION;
    let rawCustom = JSON.parse(localStorage.getItem('customWebsites')) || [];
    const pinnedStored = localStorage.getItem('pinnedSites');
    let rawPinned = pinnedStored ? (JSON.parse(pinnedStored) || []) : null;
    let rawDeleted = JSON.parse(localStorage.getItem('deletedSites')) || [];

    rawCustom = rawCustom.map(site => {
        if (!site.id) {
            site.id = 'custom_' + btoa(unescape(encodeURIComponent(site.name + site.url))).replace(/[^a-zA-Z0-9]/g,'').slice(0,16) + '_' + Date.now();
        }
        if (!site.icon && !site.image) site.icon = 'fas fa-star';
        if (!site.color) site.color = '#4a6de5';
        if (!site.iconColor) site.iconColor = '#ffffff';
        if (!site.desc) site.desc = '自定义网站';
        return site;
    });

    let deletedIds = [];
    if (rawDeleted.length > 0) {
        if (typeof rawDeleted[0] === 'string') {
            deletedIds = rawDeleted;
        } else {
            rawDeleted.forEach(d => {
                const found = originalWebsites.find(s => s.name === d.name && s.url === d.url);
                if (found) deletedIds.push(found.id);
            });
        }
    }
    if (versionChanged) {
        deletedIds = deletedIds.filter(id => !originalIds.has(id));
    }

    const available = [...originalWebsites, ...rawCustom].filter(site => !deletedIds.includes(site.id));
    const normalizePinned = (list) => {
        const seen = new Set();
        return (Array.isArray(list) ? list : []).map(p => {
            const id = typeof p === 'string' ? p : (p && p.id);
            if (!id || seen.has(id)) return null;
            const site = available.find(s => s.id === id);
            if (!site) return null;
            seen.add(id);
            return site;
        }).filter(Boolean);
    };

    rawPinned = normalizePinned(rawPinned);
    // 首次访问或版本升级后常用栏为空时，填入一组默认常用网站
    if (!rawPinned.length && (pinnedStored === null || versionChanged)) {
        rawPinned = DEFAULT_PINNED_IDS.map(id => available.find(s => s.id === id)).filter(Boolean);
    }

    localStorage.setItem('customWebsites', JSON.stringify(rawCustom));
    localStorage.setItem('pinnedSites', JSON.stringify(rawPinned));
    localStorage.setItem('deletedSites', JSON.stringify(deletedIds));
    localStorage.setItem('dataVersion', DATA_VERSION);

    return { customWebsites: rawCustom, pinnedSites: rawPinned, deletedIds };
}

const migrated = migrateData();
let customWebsites = migrated.customWebsites;
let pinnedSites = migrated.pinnedSites;
let deletedIds = migrated.deletedIds;

function saveCustom() { localStorage.setItem('customWebsites', JSON.stringify(customWebsites)); }
function savePinned() { localStorage.setItem('pinnedSites', JSON.stringify(pinnedSites)); }
function saveDeleted() { localStorage.setItem('deletedSites', JSON.stringify(deletedIds)); }

function escapeHtml(value) {
    return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

let toastTimer;
function showToast(msg, type = 'info') {
    toast.className = `toast ${type}`;
    const iconMap = { success: 'fa-check-circle', error: 'fa-times-circle', info: 'fa-info-circle', warning: 'fa-exclamation-triangle' };
    toast.innerHTML = `<i class="fas ${iconMap[type] || iconMap.info}"></i> ${escapeHtml(msg)}`;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}

function getEngineFallbackSVG(engine) {
    const svg = ENGINE_FALLBACK[engine.fallbackKey || engine.key];
    return svg || `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="12" r="10"/></svg>`;
}

function renderEngineDropdown() {
    engineTriggerName.textContent = currentEngine.name;
    engineTriggerIcon.src = currentEngine.icon;
    engineTriggerIcon.alt = currentEngine.name;
    engineTriggerIcon.style.color = currentEngine.color || '#4a6de5';

    engineTriggerIcon.onerror = function() {
        const fb = getEngineFallbackSVG(currentEngine);
        const wrap = document.createElement('span');
        wrap.innerHTML = fb;
        const svgEl = wrap.firstElementChild;
        svgEl.style.width = '18px';
        svgEl.style.height = '18px';
        svgEl.style.color = currentEngine.color || '#4a6de5';
        svgEl.classList.add('engine-trigger-icon');
        this.replaceWith(svgEl);
    };

    engineMenu.innerHTML = '';
    SEARCH_ENGINES.forEach(engine => {
        const item = document.createElement('div');
        item.className = 'engine-menu-item' + (engine.key === currentEngine.key ? ' active' : '');
        const imgHTML = `<img src="${engine.icon}" alt="${engine.name}">`;
        item.innerHTML = `${imgHTML}<span style="flex:1;">${engine.name}</span><i class="fas fa-check engine-check"></i>`;
        const img = item.querySelector('img');
        img.addEventListener('error', function() {
            const fb = getEngineFallbackSVG(engine);
            const wrap = document.createElement('span');
            wrap.innerHTML = fb;
            const svgEl = wrap.firstElementChild;
            svgEl.style.color = engine.color || '#4a6de5';
            if (this.parentNode) this.parentNode.replaceChild(svgEl, this);
        });
        item.addEventListener('click', () => {
            const prevKey = currentEngine.key;
            currentEngine = engine;
            localStorage.setItem('searchEngine', engine.key);
            renderEngineDropdown();
            closeEngineMenu();
            if (prevKey !== engine.key) showToast(`已切换搜索引擎为「${engine.name}」`, 'info');
            searchInput.focus();
        });
        engineMenu.appendChild(item);
    });
}

function openEngineMenu() {
    engineMenu.classList.remove('drop-down');
    engineMenu.classList.add('show');
    engineTrigger.classList.add('open');
    const triggerRect = engineTrigger.getBoundingClientRect();
    const menuHeight = engineMenu.offsetHeight;
    const spaceAbove = triggerRect.top;
    const spaceBelow = window.innerHeight - triggerRect.bottom;
    // 默认向上展开；上方放不下且下方更宽裕时才向下
    if (spaceAbove < menuHeight + 24 && spaceBelow > spaceAbove) {
        engineMenu.classList.add('drop-down');
    }
}
function closeEngineMenu() { engineMenu.classList.remove('show'); engineTrigger.classList.remove('open'); }
function toggleEngineMenu() { engineMenu.classList.contains('show') ? closeEngineMenu() : openEngineMenu(); }

function initSearchEngine() {
    const saved = localStorage.getItem('searchEngine');
    if (saved) {
        const found = SEARCH_ENGINES.find(e => e.key === saved);
        if (found) currentEngine = found;
    }
    renderEngineDropdown();
}

function getSuggestions(query) {
    if (!query) return { sites: [], isUrl: false };
    const q = query.toLowerCase().trim();
    const allSites = getAvailableWebsites();
    const matched = allSites.filter(site =>
        site.name.toLowerCase().includes(q) ||
        site.desc.toLowerCase().includes(q) ||
        site.category.toLowerCase().includes(q) ||
        (site.url && site.url.toLowerCase().includes(q))
    ).slice(0, 6);
    const urlPattern = /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/.*)?$/i;
    return { sites: matched, isUrl: urlPattern.test(query.trim()) };
}

function renderSuggestions(query) {
    const { sites, isUrl } = getSuggestions(query);
    if (!query.trim()) { searchSuggestions.classList.remove('show'); suggestionIndex = -1; return; }

    let html = '';
    if (sites.length > 0) {
        html += '<div class="suggestion-group-title"><i class="fas fa-bookmark"></i> 匹配网站</div>';
        sites.forEach((site) => {
            const iconStyle = `background:${site.color || '#4a6de5'};color:${site.iconColor || '#ffffff'}`;
            html += `<button class="suggestion-item" data-type="site" data-url="${site.url}">
                <div class="sug-icon" style="${iconStyle}">${getSiteIconHtml(site)}</div>
                <div class="sug-text"><div class="sug-name">${site.name}</div><div class="sug-url">${site.desc} · ${site.category}</div></div>
                <span class="sug-action"><i class="fas fa-arrow-right"></i></span></button>`;
        });
    }
    html += '<div class="suggestion-group-title"><i class="fas fa-search"></i> 搜索</div>';
    const engStyle = `background:${currentEngine.color || '#4a6de5'};color:#ffffff`;
    html += `<button class="suggestion-item" data-type="search-engine">
        <div class="sug-icon" style="${engStyle}"><img src="${currentEngine.icon}" alt="" style="width:16px;height:16px;border-radius:3px;" onerror="this.replaceWith(Object.assign(document.createElement('i'),{className:'fas fa-search'}))"></div>
        <div class="sug-text"><div class="sug-name">用 ${currentEngine.name} 搜索 "${query}"</div></div>
        <span class="sug-action search-action">搜索</span></button>`;
    if (isUrl) {
        let url = query.trim();
        if (!url.startsWith('http://') && !url.startsWith('https://')) url = 'https://' + url;
        html += `<button class="suggestion-item" data-type="url" data-url="${url}">
            <div class="sug-icon" style="background:#48bb78;color:#fff"><i class="fas fa-external-link-alt"></i></div>
            <div class="sug-text"><div class="sug-name">访问 ${url}</div></div>
            <span class="sug-action"><i class="fas fa-arrow-right"></i></span></button>`;
    }
    searchSuggestions.innerHTML = html;
    watchFaviconImages(searchSuggestions);
    searchSuggestions.classList.add('show');
    suggestionIndex = -1;

    searchSuggestions.querySelectorAll('.suggestion-item').forEach(item => {
        item.addEventListener('click', () => {
            const type = item.dataset.type;
            if (type === 'site' || type === 'url') { window.open(item.dataset.url, '_blank'); }
            else if (type === 'search-engine') { window.open(currentEngine.url.replace('{query}', encodeURIComponent(searchInput.value.trim())), '_blank'); }
            searchSuggestions.classList.remove('show');
        });
    });
}

function highlightSuggestion(direction) {
    const items = searchSuggestions.querySelectorAll('.suggestion-item');
    if (!items.length) return;
    items.forEach(i => i.classList.remove('highlighted'));
    suggestionIndex += direction;
    if (suggestionIndex < 0) suggestionIndex = items.length - 1;
    if (suggestionIndex >= items.length) suggestionIndex = 0;
    items[suggestionIndex].classList.add('highlighted');
    items[suggestionIndex].scrollIntoView({ block: 'nearest' });
}

function activateSuggestion() {
    const items = searchSuggestions.querySelectorAll('.suggestion-item');
    if (suggestionIndex >= 0 && suggestionIndex < items.length) {
        items[suggestionIndex].click();
    } else {
        const q = searchInput.value.trim();
        if (!q) return;
        const urlPattern = /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}(\/.*)?$/i;
        if (urlPattern.test(q)) {
            let fullUrl = q.startsWith('http') ? q : 'https://' + q;
            window.open(fullUrl, '_blank');
        } else {
            window.open(currentEngine.url.replace('{query}', encodeURIComponent(q)), '_blank');
        }
    }
    searchSuggestions.classList.remove('show');
    searchInput.value = '';
}

function getAvailableCategories() {
    const set = new Set();
    getDirectoryWebsites().forEach(site => set.add(site.category));
    PRESET_CATEGORIES.forEach(cat => set.add(cat));
    return Array.from(set).sort((a, b) => {
        const aIdx = PRESET_CATEGORIES.indexOf(a);
        const bIdx = PRESET_CATEGORIES.indexOf(b);
        if (aIdx === -1 && bIdx === -1) return a.localeCompare(b, 'zh-CN');
        if (aIdx === -1) return 1;
        if (bIdx === -1) return -1;
        return aIdx - bIdx;
    });
}

function populateCategorySelect(selectedValue) {
    const hasSelectedArg = selectedValue !== undefined;
    const currentVal = hasSelectedArg ? (selectedValue || '') : (siteCategorySelect.value || '');
    const cats = getAvailableCategories();

    let extraVal = '';
    if (currentVal && !cats.includes(currentVal)) {
        extraVal = currentVal;
    }

    siteCategorySelect.innerHTML = '';

    const emptyOpt = document.createElement('option');
    emptyOpt.value = '';
    emptyOpt.textContent = '— 选择分类 —';
    siteCategorySelect.appendChild(emptyOpt);

    cats.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        siteCategorySelect.appendChild(opt);
    });

    if (extraVal) {
        const opt = document.createElement('option');
        opt.value = extraVal;
        opt.textContent = extraVal;
        siteCategorySelect.appendChild(opt);
    }

    if (currentVal) {
        siteCategorySelect.value = currentVal;
    }
}

function initCategoryCombo() {
    populateCategorySelect();

    siteCategorySelect.addEventListener('change', () => {
        const val = siteCategorySelect.value;
        siteCategoryInput.value = val;
        if (val) showToast(`分类已选择「${val}」`, 'info');
    });

    siteCategoryInput.addEventListener('input', () => {
        const val = siteCategoryInput.value.trim();
        const opts = Array.from(siteCategorySelect.options).map(o => o.value);
        if (opts.includes(val)) {
            siteCategorySelect.value = val;
        } else {
            siteCategorySelect.value = '';
        }
    });

    siteCategoryInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const val = siteCategoryInput.value.trim();
            if (val) {
                const opts = Array.from(siteCategorySelect.options).map(o => o.value);
                if (!opts.includes(val)) {
                    const opt = document.createElement('option');
                    opt.value = val;
                    opt.textContent = val;
                    siteCategorySelect.appendChild(opt);
                }
                siteCategorySelect.value = val;
                showToast(`将使用分类「${val}」`, 'info');
            }
            siteNameInput.focus();
            e.preventDefault();
        }
    });
}

function getSelectedCategory() {
    const inputVal = siteCategoryInput.value.trim();
    if (inputVal) return inputVal;
    return siteCategorySelect.value.trim() || '其他';
}

/* ---------- 网站图标（favicon）：自动获取自定义网站的图标 ---------- */
/* 候选地址：优先站点自身的 /favicon.ico，失败后依次尝试可跨域加载的图标服务 */
function buildFaviconCandidates(rawUrl) {
    let u;
    try { u = new URL(String(rawUrl || '').trim()); } catch (e) { return []; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return [];
    const host = u.hostname;
    if (!host) return [];
    return [
        u.origin + '/favicon.ico',
        'https://favicon.im/' + host + '?larger=true',
        'https://icons.duckduckgo.com/ip3/' + host + '.ico',
        'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(host) + '&sz=64'
    ];
}

/* 生成站点图标 HTML：自定义站点选了「网站图标」时先加载 favicon，全部失败再由全局 error 监听回退为预设图标 */
function getSiteIconHtml(site) {
    if (site.image) {
        /* 矢量线条符号（Simple Icons SVG）统一加 is-glyph 按比例内缩，位图图标铺满图标块 */
        const glyphClass = /\.svg(?:[?#]|$)/i.test(site.image) ? ' is-glyph' : '';
        return `<img class="site-icon-img${glyphClass}" src="${escapeHtml(site.image)}" alt="" loading="lazy" decoding="async">`;
    }
    const fallbackIcon = escapeHtml(site.icon || 'fas fa-globe');
    if (site.iconMode === 'favicon') {
        const list = buildFaviconCandidates(site.url);
        if (list.length) {
            return `<img class="site-icon-img site-favicon" src="${escapeHtml(list[0])}" alt="" decoding="async" referrerpolicy="no-referrer" data-favicon-site="${escapeHtml(site.url)}" data-favicon-step="0" data-fallback-icon="${fallbackIcon}">`;
        }
    }
    return `<i class="${fallbackIcon}"></i>`;
}

/* 资源加载失败事件不冒泡，用捕获阶段监听统一处理：依次换下一个 favicon 源，全部失败换成预设图标 */
const faviconTimers = new WeakMap();
const FAVICON_LOAD_TIMEOUT = 3500;

function clearFaviconTimer(img) {
    const timer = faviconTimers.get(img);
    if (timer) {
        clearTimeout(timer);
        faviconTimers.delete(img);
    }
}

function armFaviconTimer(img) {
    clearFaviconTimer(img);
    const timer = setTimeout(() => {
        faviconTimers.delete(img);
        if (!img.isConnected) return;
        if (img.complete && img.naturalWidth > 0) return;
        /* 远端图标服务可能长时间无响应：超时后直接换下一个候选源 */
        advanceFavicon(img);
    }, FAVICON_LOAD_TIMEOUT);
    faviconTimers.set(img, timer);
}

function advanceFavicon(img) {
    const list = buildFaviconCandidates(img.dataset.faviconSite);
    const nextStep = (parseInt(img.dataset.faviconStep, 10) || 0) + 1;
    if (nextStep < list.length) {
        img.dataset.faviconStep = String(nextStep);
        img.src = list[nextStep];
        armFaviconTimer(img);
        return;
    }
    clearFaviconTimer(img);
    const icon = document.createElement('i');
    icon.className = img.dataset.fallbackIcon || 'fas fa-globe';
    img.replaceWith(icon);
}

/* 渲染完成后为尚未结束的 favicon 图片挂上超时保护 */
function watchFaviconImages(root) {
    (root || document).querySelectorAll('img.site-favicon').forEach(img => {
        if (faviconTimers.has(img)) return;
        /* 已结束的加载（成功或失败）交给 load / error 事件处理，只为仍在加载中的图片挂超时 */
        if (img.complete) return;
        armFaviconTimer(img);
    });
}

document.addEventListener('error', (event) => {
    const img = event.target;
    if (!img || img.tagName !== 'IMG' || !img.dataset || img.dataset.faviconSite === undefined) return;
    advanceFavicon(img);
}, true);

document.addEventListener('load', (event) => {
    const img = event.target;
    if (!img || img.tagName !== 'IMG' || !img.dataset || img.dataset.faviconSite === undefined) return;
    clearFaviconTimer(img);
}, true);

function cancelFaviconProbe() {
    clearTimeout(faviconProbeTimer);
    faviconProbeTimer = null;
    faviconProbeSeq++;
}

function scheduleFaviconProbe(delay) {
    clearTimeout(faviconProbeTimer);
    faviconProbeTimer = setTimeout(() => {
        faviconProbeTimer = null;
        probeFaviconForPreview();
    }, delay || 0);
}

function updateFaviconTip() {
    if (!faviconStatusEl) return;
    const useFavicon = iconMode === 'favicon';
    faviconStatusEl.hidden = !useFavicon;
    if (!useFavicon) return;
    let text;
    if (previewFavicon.status === 'loading') text = '正在获取网站图标…';
    else if (previewFavicon.status === 'ok') text = '已获取网站图标，保存后显示在卡片上';
    else if (previewFavicon.status === 'fail') text = '未获取到网站图标，将改用预设图标显示';
    else if (siteUrlInput && siteUrlInput.value.trim()) text = '请输入完整有效的网址（如 https://example.com）';
    else text = '输入网址后自动获取该网站图标，未获取到时回退为预设图标';
    faviconStatusEl.textContent = text;
    faviconStatusEl.classList.toggle('warn', previewFavicon.status === 'fail');
    refreshPanelHeight();
}

/* 在表单里探测一次 favicon 用于预览（与卡片使用同一组候选地址） */
function probeFaviconForPreview() {
    if (iconMode !== 'favicon') return;
    const token = ++faviconProbeSeq;
    const raw = siteUrlInput ? siteUrlInput.value.trim() : '';
    const parsed = raw ? normalizeSiteUrl(raw) : { error: 'empty' };
    if (!raw || parsed.error) {
        previewFavicon = { status: 'idle', url: '' };
        updateLivePreview();
        return;
    }
    const list = buildFaviconCandidates(parsed.url);
    if (!list.length) {
        previewFavicon = { status: 'idle', url: '' };
        updateLivePreview();
        return;
    }
    previewFavicon = { status: 'loading', url: '' };
    updateLivePreview();
    let idx = 0;
    const tryNext = () => {
        if (token !== faviconProbeSeq || iconMode !== 'favicon') return;
        if (idx >= list.length) {
            previewFavicon = { status: 'fail', url: '' };
            updateLivePreview();
            return;
        }
        const candidate = list[idx++];
        const probe = new Image();
        let settled = false;
        const finish = (ok) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            if (token !== faviconProbeSeq || iconMode !== 'favicon') return;
            if (ok) {
                previewFavicon = { status: 'ok', url: candidate };
                updateLivePreview();
            } else {
                tryNext();
            }
        };
        const timer = setTimeout(() => finish(false), 4500);
        probe.referrerPolicy = 'no-referrer';
        probe.onload = () => finish(true);
        probe.onerror = () => finish(false);
        probe.src = candidate;
    };
    tryNext();
}

function setIconMode(mode, opts) {
    iconMode = mode === 'preset' ? 'preset' : 'favicon';
    if (iconPickerContainer) iconPickerContainer.classList.toggle('mode-favicon', iconMode === 'favicon');
    if (iconSourceSwitch) {
        Array.prototype.forEach.call(iconSourceSwitch.querySelectorAll('.icon-source-btn'), (btn) => {
            const on = btn.dataset.source === iconMode;
            btn.classList.toggle('active', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
    }
    if (iconMode === 'preset') {
        cancelFaviconProbe();
        previewFavicon = { status: 'idle', url: '' };
        if (iconPickerPanel) iconPickerPanel.classList.remove('show');
        if (iconPickerTrigger) iconPickerTrigger.classList.remove('open');
    } else if (!opts || !opts.silent) {
        scheduleFaviconProbe(0);
    }
    updateLivePreview();
}

function getPreviewIconClass() {
    if (selectedIcon) return selectedIcon.icon;
    if (editingSiteId && editingBaseIcon) return editingBaseIcon;
    return PRESET_ICONS[0].icon;
}

function updateLivePreview() {
    const useFavicon = iconMode === 'favicon';
    const favUrl = useFavicon && previewFavicon.status === 'ok' ? previewFavicon.url : '';
    const iconClass = getPreviewIconClass();
    const iconHTML = favUrl
        ? `<img class="favicon-img" src="${escapeHtml(favUrl)}" alt="">`
        : `<i class="${iconClass}"></i>`;
    const previewStyle = `background:${selectedBgColor};color:${selectedIconColor}`;
    iconLivePreview.style.cssText = previewStyle;
    iconLivePreview.innerHTML = iconHTML;
    selectedIconPreview.style.cssText = previewStyle;
    selectedIconPreview.innerHTML = iconHTML;

    const fallbackLabel = selectedIcon ? selectedIcon.label : '默认图标';
    if (useFavicon) {
        if (favUrl) {
            selectedIconName.textContent = '网站图标';
            selectedIconName.classList.remove('placeholder');
            previewDesc.textContent = '已获取该网站图标';
        } else {
            selectedIconName.textContent = '网站图标（自动获取）';
            selectedIconName.classList.add('placeholder');
            if (previewFavicon.status === 'loading') previewDesc.textContent = '正在获取网站图标…';
            else if (previewFavicon.status === 'fail') previewDesc.textContent = `未获取到，回退为「${fallbackLabel}」`;
            else previewDesc.textContent = '输入网址后自动获取';
        }
    } else if (selectedIcon) {
        selectedIconName.textContent = selectedIcon.label;
        selectedIconName.classList.remove('placeholder');
        previewDesc.textContent = `${selectedIcon.label} · 图案${selectedIconColor} · 背景${selectedBgColor}`;
    } else if (editingSiteId && editingBaseIcon) {
        selectedIconName.textContent = '当前图标';
        selectedIconName.classList.remove('placeholder');
        previewDesc.textContent = `当前图标 · 图案${selectedIconColor} · 背景${selectedBgColor}`;
    } else {
        selectedIconName.textContent = '默认图标（' + PRESET_ICONS[0].label + '）';
        selectedIconName.classList.add('placeholder');
        previewDesc.textContent = `默认图标 · 图案${selectedIconColor} · 背景${selectedBgColor}`;
    }
    updateFaviconTip();
}

function renderIconGrid() {
    iconGrid.innerHTML = '';
    PRESET_ICONS.forEach((preset) => {
        const el = document.createElement('div');
        el.className = 'icon-option';
        el.style.background = selectedBgColor;
        el.style.color = selectedIconColor;
        el.innerHTML = `<i class="${preset.icon}"></i>`;
        el.title = preset.label;
        el.addEventListener('click', () => {
            selectedIcon = preset;
            markSelectedIconOption();
            updateLivePreview();
        });
        iconGrid.appendChild(el);
    });
    markSelectedIconOption();
}

function markSelectedIconOption() {
    iconGrid.querySelectorAll('.icon-option').forEach(o => o.classList.remove('selected'));
    if (!selectedIcon) return;
    const idx = PRESET_ICONS.findIndex(p => p.icon === selectedIcon.icon);
    if (idx >= 0) iconGrid.children[idx].classList.add('selected');
}

let colorPalette = COLOR_PALETTE.slice();

function ensurePaletteColor(color) {
    if (!color) return false;
    const upper = String(color).toUpperCase();
    if (colorPalette.some(c => c.hex.toUpperCase() === upper)) return false;
    colorPalette.push({ hex: color, name: '自定义' });
    return true;
}

function renderColorPalettes() {
    [['#iconColorRow', 'icon'], ['#bgColorRow', 'bg']].forEach(([selector, target]) => {
        const row = document.querySelector(selector);
        if (!row) return;
        row.querySelectorAll('.color-dot').forEach(d => d.remove());
        colorPalette.forEach(c => {
            const dot = document.createElement('div');
            dot.className = 'color-dot';
            dot.dataset.target = target;
            dot.dataset.color = c.hex;
            dot.style.background = c.hex;
            dot.title = `${c.name} ${c.hex}`;
            row.appendChild(dot);
        });
    });
    syncColorDots();
    refreshPanelHeight();
}

function syncColorDots() {
    document.querySelectorAll('.color-dot').forEach(d => {
        const current = d.dataset.target === 'icon' ? selectedIconColor : selectedBgColor;
        d.classList.toggle('selected', d.dataset.color.toUpperCase() === String(current || '').toUpperCase());
    });
}

function syncColorUI() {
    const iconAdded = ensurePaletteColor(selectedIconColor);
    const bgAdded = ensurePaletteColor(selectedBgColor);
    if (iconAdded || bgAdded) renderColorPalettes();
    else syncColorDots();
}

function initIconPicker() {
    renderColorPalettes();
    renderIconGrid();
    updateLivePreview();
    iconPickerTrigger.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = iconPickerPanel.classList.toggle('show');
        iconPickerTrigger.classList.toggle('open', isOpen);
        refreshPanelHeight();
    });
    if (iconSourceSwitch) {
        iconSourceSwitch.addEventListener('click', (e) => {
            const btn = e.target.closest('.icon-source-btn');
            if (!btn) return;
            if (btn.dataset.source === iconMode) return;
            setIconMode(btn.dataset.source);
            refreshPanelHeight();
        });
    }
    if (siteUrlInput) {
        siteUrlInput.addEventListener('input', () => {
            if (iconMode === 'favicon') scheduleFaviconProbe(450);
        });
        siteUrlInput.addEventListener('change', () => {
            if (iconMode === 'favicon') scheduleFaviconProbe(0);
        });
    }
    ['#iconColorRow', '#bgColorRow'].forEach(selector => {
        const row = document.querySelector(selector);
        if (!row) return;
        row.addEventListener('click', (e) => {
            const dot = e.target.closest('.color-dot');
            if (!dot) return;
            e.stopPropagation();
            if (dot.dataset.target === 'icon') selectedIconColor = dot.dataset.color;
            else selectedBgColor = dot.dataset.color;
            syncColorUI();
            renderIconGrid();
            updateLivePreview();
        });
    });
}

document.addEventListener('contextmenu', (e) => {
    const card = e.target.closest('.website-card, .quick-site, .work-card');
    if (card) {
        e.preventDefault();
        const siteId = card.dataset.id;
        currentSite = getAvailableWebsites().find(site => site.id === siteId);
        if (currentSite) {
            const rect = card.getBoundingClientRect();
            contextMenu.style.top = `${Math.min(rect.bottom + 4, window.innerHeight - 150)}px`;
            contextMenu.style.left = `${Math.min(rect.left, window.innerWidth - 186)}px`;
            contextMenu.classList.add('show');
            pinSite.innerHTML = pinnedSites.some(s => s.id === currentSite.id)
                ? '<i class="fas fa-thumbtack"></i> 取消固定' : '<i class="fas fa-thumbtack"></i> 固定到常用栏';
            editSite.style.display = !originalIds.has(currentSite.id) ? '' : 'none';
        }
    } else {
        contextMenu.classList.remove('show');
        currentSite = null;
    }
});

document.addEventListener('click', (e) => {
    if (!e.target.closest('.context-menu')) contextMenu.classList.remove('show');
    if (!e.target.closest('.icon-picker-container')) {
        if (iconPickerPanel.classList.contains('show')) {
            iconPickerPanel.classList.remove('show');
            iconPickerTrigger.classList.remove('open');
            refreshPanelHeight();
        }
    }
    if (!e.target.closest('.engine-dropdown')) closeEngineMenu();
    if (!e.target.closest('.search-bar')) searchSuggestions.classList.remove('show');
});

pinSite.addEventListener('click', () => {
    if (!currentSite) return;
    const isPinned = pinnedSites.some(s => s.id === currentSite.id);
    if (isPinned) {
        pinnedSites = pinnedSites.filter(s => s.id !== currentSite.id);
        showToast(`已取消固定「${currentSite.name}」`, 'info');
    } else {
        pinnedSites.push(currentSite);
        showToast(`已固定「${currentSite.name}」到常用栏`, 'success');
    }
    savePinned();
    renderQuickSites();
    renderWebsites();
    contextMenu.classList.remove('show');
});

editSite.addEventListener('click', () => {
    if (!currentSite) return;
    siteNameInput.value = currentSite.name;
    siteUrlInput.value = currentSite.url;
    siteDescInput.value = currentSite.desc || '';

    const editCat = currentSite.category || '';
    siteCategoryInput.value = editCat;
    populateCategorySelect(editCat);

    selectedIcon = null;
    editingBaseIcon = currentSite.icon || '';
    if (currentSite.icon) {
        const found = PRESET_ICONS.find(p => p.icon === currentSite.icon);
        if (found) selectedIcon = found;
    }
    selectedIconColor = currentSite.iconColor || '#ffffff';
    selectedBgColor = currentSite.color || '#4a6de5';
    syncColorUI();
    renderIconGrid();
    editingSiteId = currentSite.id;
    setIconMode(currentSite.iconMode === 'favicon' ? 'favicon' : 'preset', { silent: true });
    if (iconMode === 'favicon') scheduleFaviconProbe(0);
    updateLivePreview();
    addSiteBtn.innerHTML = '<i class="fas fa-save"></i> 保存修改';
    if (cancelEditBtn) cancelEditBtn.hidden = false;
    showToast('正在编辑，修改后点击保存', 'info');
    setPanelCollapsed(false);
    document.querySelector('.custom-site').scrollIntoView({ behavior: 'smooth', block: 'center' });
    contextMenu.classList.remove('show');
});

deleteSite.addEventListener('click', () => {
    if (!currentSite) return;
    if (confirm(`确定要删除「${currentSite.name}」吗？`)) {
        const wasEditing = editingSiteId === currentSite.id;
        if (!deletedIds.includes(currentSite.id)) { deletedIds.push(currentSite.id); saveDeleted(); }
        customWebsites = customWebsites.filter(s => s.id !== currentSite.id);
        saveCustom();
        pinnedSites = pinnedSites.filter(s => s.id !== currentSite.id);
        savePinned();
        if (wasEditing) resetAddForm();
        renderCategoryTabs();
        renderWebsites();
        renderQuickSites();
        renderPersonalWorks();
        populateCategorySelect();
        contextMenu.classList.remove('show');
        showToast(`已删除「${currentSite.name}」`, 'success');
    }
});

function getAvailableWebsites() {
    return [...originalWebsites, ...customWebsites].filter(site => !deletedIds.includes(site.id));
}

/* 「更多网站」目录不收录个人作品（个人作品只在页面底部独立展示） */
function getDirectoryWebsites() {
    return getAvailableWebsites().filter(site => !site.personal);
}

function getAllCategoriesRaw() {
    const set = new Set();
    getDirectoryWebsites().forEach(site => set.add(site.category));
    return Array.from(set);
}

function getAllCategories() { return ['全部', ...getAllCategoriesRaw()]; }

function renderCategoryTabs() {
    const categories = getAllCategories();
    categoryTabs.innerHTML = '';
    const allSites = getDirectoryWebsites();
    categories.forEach(category => {
        const tab = document.createElement('div');
        tab.className = 'tab' + (category === currentCategory ? ' active' : '');
        tab.dataset.category = category;
        const count = category === '全部' ? allSites.length : allSites.filter(s => s.category === category).length;
        tab.innerHTML = `${escapeHtml(category)}<span class="tab-count">${count}</span>`;
        tab.addEventListener('click', () => {
            currentCategory = category;
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            renderWebsites();
            showToast(`已切换到「${category}」分类`, 'info');
        });
        categoryTabs.appendChild(tab);
    });
}

/* 个人作品独立展示区：读取带 personal 标记的站点，自动跟随删除 / 重置 */
function renderPersonalWorks() {
    if (!worksGridEl || !worksShowcaseEl) return;
    const works = getAvailableWebsites().filter(site => site.personal);
    worksGridEl.innerHTML = works.map(site => {
        const iconColor = site.iconColor || '#ffffff';
        const bgColor = site.color || '#4a6de5';
        const safeName = escapeHtml(site.name);
        const iconHtml = getSiteIconHtml(site);
        const cardClass = 'work-card' + (site.accentCard ? ' work-card--accent' : '');
        return `<a class="${cardClass}" data-id="${escapeHtml(site.id)}" href="${escapeHtml(site.url)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(site.desc || site.name)}（右键可固定到常用栏）">
            <span class="work-icon" style="background:${escapeHtml(bgColor)};color:${escapeHtml(iconColor)}">${iconHtml}</span>
            <span class="work-info">
                <span class="work-name">${safeName}</span>
                <span class="work-desc">${escapeHtml(site.desc || '')}</span>
            </span>
            <i class="fas fa-arrow-up-right-from-square work-arrow" aria-hidden="true"></i>
        </a>`;
    }).join('');
    worksShowcaseEl.hidden = works.length === 0;
    watchFaviconImages(worksGridEl);
}

/* 底部个人作品区：默认折叠，展开状态记在本地 */
function initWorksToggle() {
    if (!worksShowcaseEl || !worksToggle) return;
    const label = worksToggle.querySelector('.works-toggle-label');
    const apply = (open, persist) => {
        worksShowcaseEl.classList.toggle('open', open);
        worksToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (label) label.textContent = open ? '收起' : '展开';
        if (persist) {
            try { localStorage.setItem('worksExpanded', open ? 'true' : 'false'); } catch (e) { /* ignore */ }
        }
    };
    apply(localStorage.getItem('worksExpanded') === 'true', false);
    worksToggle.addEventListener('click', () => {
        apply(!worksShowcaseEl.classList.contains('open'), true);
    });
}

function renderQuickSites() {
    if (!quickSitesEl) return;
    const available = getAvailableWebsites();
    const pinned = pinnedSites
        .map(p => available.find(site => site.id === (typeof p === 'string' ? p : p && p.id)))
        .filter(Boolean);

    if (!pinned.length) {
        quickSitesEl.innerHTML = '<span class="quick-empty"><i class="fas fa-thumbtack"></i> 右键网站卡片，把常用网站固定在这里</span>';
        return;
    }

    quickSitesEl.innerHTML = pinned.map(site => {
        const iconColor = site.iconColor || '#ffffff';
        const bgColor = site.color || '#4a6de5';
        const iconHtml = getSiteIconHtml(site);
        return `<a class="quick-site" data-id="${escapeHtml(site.id)}" href="${escapeHtml(site.url)}" target="_blank" rel="noopener noreferrer" draggable="false" title="${escapeHtml(site.desc || site.name)}（右键取消固定 · 拖动调整顺序）">
            <span class="quick-icon" style="background:${escapeHtml(bgColor)};color:${escapeHtml(iconColor)}">${iconHtml}</span>
            <span class="quick-name">${escapeHtml(site.name)}</span>
        </a>`;
    }).join('');
    watchFaviconImages(quickSitesEl);
}

/* 按当前 DOM 顺序回写常用栏排序（只在顺序确实变化时保存） */
function commitQuickOrder() {
    if (!quickSitesEl) return;
    const ids = Array.from(quickSitesEl.querySelectorAll('.quick-site')).map(el => el.dataset.id);
    if (!ids.length) return;
    const byId = new Map(pinnedSites.map(site => [site.id, site]));
    const next = [];
    ids.forEach(id => {
        if (byId.has(id)) {
            next.push(byId.get(id));
            byId.delete(id);
        }
    });
    byId.forEach(site => next.push(site));
    const before = pinnedSites.map(s => s.id).join('|');
    const after = next.map(s => s.id).join('|');
    if (before === after) return;
    pinnedSites = next;
    savePinned();
}

/* 常用栏拖动排序（参考 Edge 新建标签页的快速链接）：
   拖起后胶囊跟随指针浮起，原位留下虚位占位；相邻胶囊用 FLIP 平滑让位；松手后胶囊滑入落点 */
function initQuickReorder() {
    if (!quickSitesEl) return;
    const DRAG_THRESHOLD = 4;
    const TOUCH_HOLD_MS = 320;
    const FLIP_MS = 230;
    const SETTLE_MS = 180;
    let drag = null;
    let settling = null;
    let suppressClick = false;
    let suppressTimer = 0;
    const flipAnimations = new WeakMap();

    const reducedMotion = () => {
        try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
    };

    function stopTimer(d) {
        if (d && d.timer) {
            clearTimeout(d.timer);
            d.timer = null;
        }
    }

    function suppressNextClick() {
        suppressClick = true;
        clearTimeout(suppressTimer);
        suppressTimer = setTimeout(() => { suppressClick = false; }, 120);
    }

    function createPlaceholder(rect) {
        const ph = document.createElement('span');
        ph.className = 'quick-placeholder';
        ph.setAttribute('aria-hidden', 'true');
        ph.style.width = rect.width + 'px';
        ph.style.height = rect.height + 'px';
        return ph;
    }

    /* 指针是否应排在该胶囊之前（按略过中线与行序判断，支持换行布局） */
    function pointerBeforeItem(el, px, py) {
        const left = el.offsetLeft;
        const top = el.offsetTop;
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        if (py < top) return true;
        if (py > top + h) return false;
        return px < left + w / 2;
    }

    function flip(el, dx, dy) {
        if (reducedMotion() || !el.animate) return;
        const old = flipAnimations.get(el);
        if (old) { try { old.cancel(); } catch (e) { /* ignore */ } }
        const anim = el.animate(
            [{ transform: 'translate(' + dx + 'px, ' + dy + 'px)' }, { transform: 'translate(0, 0)' }],
            { duration: FLIP_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }
        );
        flipAnimations.set(el, anim);
        const clear = () => { if (flipAnimations.get(el) === anim) flipAnimations.delete(el); };
        anim.addEventListener('finish', clear);
        anim.addEventListener('cancel', clear);
    }

    function movePlaceholderTo(anchor) {
        const ph = drag.placeholder;
        if (anchor) {
            if (ph.nextElementSibling === anchor) return;
        } else if (quickSitesEl.lastElementChild === ph) {
            return;
        }
        const items = Array.from(quickSitesEl.querySelectorAll('.quick-site'));
        const before = items.map(el => ({ el: el, x: el.offsetLeft, y: el.offsetTop }));
        if (anchor) quickSitesEl.insertBefore(ph, anchor);
        else quickSitesEl.appendChild(ph);
        before.forEach(item => {
            const dx = item.x - item.el.offsetLeft;
            const dy = item.y - item.el.offsetTop;
            if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) flip(item.el, dx, dy);
        });
    }

    function updatePlaceholder(px, py) {
        if (!drag || !drag.active) return;
        const crect = quickSitesEl.getBoundingClientRect();
        const lx = px - crect.left - quickSitesEl.clientLeft;
        const ly = py - crect.top - quickSitesEl.clientTop;
        let anchor = null;
        const items = quickSitesEl.querySelectorAll('.quick-site');
        for (let i = 0; i < items.length; i++) {
            if (pointerBeforeItem(items[i], lx, ly)) { anchor = items[i]; break; }
        }
        movePlaceholderTo(anchor);
    }

    function activate(e) {
        if (!drag || drag.active) return;
        stopTimer(drag);
        const d = drag;
        const el = d.el;
        const rect = el.getBoundingClientRect();
        const px = e && e.clientX != null ? e.clientX : d.lastX;
        const py = e && e.clientY != null ? e.clientY : d.lastY;
        d.active = true;
        d.grabX = px - rect.left;
        d.grabY = py - rect.top;
        d.startRect = { left: rect.left, top: rect.top, width: rect.width, height: rect.height };
        d.placeholder = createPlaceholder(rect);
        el.parentNode.insertBefore(d.placeholder, el);
        /* 脱离容器挂到 body，避免祖先 transform 影响 fixed 定位，也便于让占位符参与换行布局 */
        el.classList.add('dragging');
        el.style.position = 'fixed';
        el.style.left = rect.left + 'px';
        el.style.top = rect.top + 'px';
        el.style.width = rect.width + 'px';
        el.style.height = rect.height + 'px';
        el.style.margin = '0';
        el.style.transform = 'translate(0px, 0px) scale(1.04)';
        document.body.appendChild(el);
        quickSitesEl.classList.add('sorting');
        document.body.classList.add('quick-sorting');
    }

    function updateTransform(e) {
        const d = drag;
        if (!d || !d.active) return;
        const x = e.clientX - d.grabX - d.startRect.left;
        const y = e.clientY - d.grabY - d.startRect.top;
        d.el.style.transform = 'translate(' + x + 'px, ' + y + 'px) scale(1.04)';
    }

    function finalize(d) {
        if (settling === d) settling = null;
        const el = d.el;
        const ph = d.placeholder;
        el.classList.remove('dragging');
        el.removeAttribute('style');
        if (ph && ph.parentNode === quickSitesEl) quickSitesEl.insertBefore(el, ph);
        else quickSitesEl.appendChild(el);
        if (ph && ph.parentNode) ph.parentNode.removeChild(ph);
        quickSitesEl.classList.remove('sorting');
        document.body.classList.remove('quick-sorting');
        commitQuickOrder();
        /* 移除内联样式后个别情况下会残留空的 style 属性，下一帧再清一次 */
        if (typeof requestAnimationFrame === 'function') {
            requestAnimationFrame(() => {
                if (el.isConnected && el.getAttribute('style') === '') el.removeAttribute('style');
            });
        }
    }

    function settle(d, animate) {
        const el = d.el;
        const ph = d.placeholder;
        if (!animate || reducedMotion() || !el.animate || !ph || !ph.parentNode) {
            finalize(d);
            return;
        }
        const target = ph.getBoundingClientRect();
        const tx = target.left - d.startRect.left;
        const ty = target.top - d.startRect.top;
        settling = d;
        let finished = false;
        let anim = null;
        const done = () => {
            if (finished) return;
            finished = true;
            clearTimeout(timer);
            if (anim) { try { anim.cancel(); } catch (e) { /* ignore */ } }
            finalize(d);
        };
        try {
            anim = el.animate(
                [{ transform: el.style.transform || 'translate(0px, 0px) scale(1.04)' },
                 { transform: 'translate(' + tx + 'px, ' + ty + 'px) scale(1)' }],
                { duration: SETTLE_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' }
            );
        } catch (e) {
            finalize(d);
            return;
        }
        const timer = setTimeout(done, SETTLE_MS + 90);
        if (anim.finished && anim.finished.then) anim.finished.then(done, done);
        else anim.addEventListener('finish', done);
    }

    function endDrag(e) {
        if (!drag) return;
        if (e && e.pointerId !== undefined && e.pointerId !== drag.pointerId) return;
        const d = drag;
        drag = null;
        stopTimer(d);
        if (!d.active) return;
        suppressNextClick();
        const animate = !!e && e.type !== 'pointercancel';
        settle(d, animate);
    }

    quickSitesEl.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (drag || settling) return;
        const el = e.target.closest ? e.target.closest('.quick-site') : null;
        if (!el || !quickSitesEl.contains(el)) return;
        if (quickSitesEl.querySelectorAll('.quick-site').length < 2) return;
        suppressClick = false;
        clearTimeout(suppressTimer);
        drag = {
            el: el,
            pointerId: e.pointerId,
            pointerType: e.pointerType || 'mouse',
            startX: e.clientX,
            startY: e.clientY,
            lastX: e.clientX,
            lastY: e.clientY,
            active: false,
            timer: null,
            placeholder: null,
            startRect: null,
            grabX: 0,
            grabY: 0
        };
        if (drag.pointerType === 'touch') {
            drag.timer = setTimeout(() => {
                if (!drag) return;
                drag.timer = null;
                activate({ clientX: drag.lastX, clientY: drag.lastY });
            }, TOUCH_HOLD_MS);
        }
    });

    document.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.pointerId) return;
        drag.lastX = e.clientX;
        drag.lastY = e.clientY;
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (!drag.active) {
            if (drag.pointerType === 'touch') {
                /* 长按前就移动视为页面滚动，不进入排序 */
                if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
                    stopTimer(drag);
                    drag = null;
                }
                return;
            }
            if (Math.abs(dx) < DRAG_THRESHOLD && Math.abs(dy) < DRAG_THRESHOLD) return;
            activate(e);
            if (!drag || !drag.active) return;
        }
        if (e.cancelable) e.preventDefault();
        updateTransform(e);
        updatePlaceholder(e.clientX, e.clientY);
    }, { passive: false });

    document.addEventListener('pointerup', endDrag);
    document.addEventListener('pointercancel', endDrag);
    window.addEventListener('blur', () => { if (drag) endDrag(null); });

    /* 触屏长按进入排序后阻止页面滚动，直至松手 */
    document.addEventListener('touchmove', (e) => {
        if (drag && drag.active && e.cancelable) e.preventDefault();
    }, { passive: false });

    /* 捕获阶段拦截拖拽结束后的那次 click，避免误打开链接 */
    document.addEventListener('click', (e) => {
        if (!suppressClick) return;
        suppressClick = false;
        clearTimeout(suppressTimer);
        e.preventDefault();
        e.stopPropagation();
    }, true);

    quickSitesEl.addEventListener('dragstart', (e) => {
        if (e.target.closest && e.target.closest('.quick-site')) e.preventDefault();
    });
}

function renderWebsites() {
    websitesGrid.innerHTML = '';
    let allWebsites = getDirectoryWebsites();
    if (currentCategory !== '全部') allWebsites = allWebsites.filter(site => site.category === currentCategory);
    const searchTerm = searchInput.value.toLowerCase().trim();
    if (searchTerm) {
        allWebsites = allWebsites.filter(site =>
            site.name.toLowerCase().includes(searchTerm) ||
            site.desc.toLowerCase().includes(searchTerm) ||
            site.category.toLowerCase().includes(searchTerm));
    }
    if (allWebsites.length === 0) {
        websitesGrid.innerHTML = `<div class="empty-state"><i class="fas fa-search"></i><h3>未找到匹配的网站</h3><p>尝试修改搜索关键词或选择其他分类</p></div>`;
        return;
    }
    allWebsites.forEach(site => {
        const card = document.createElement('a');
        card.className = 'website-card';
        card.dataset.id = site.id;
        card.href = site.url;
        card.target = '_blank';
        card.rel = 'noopener noreferrer';
        const iconColor = site.iconColor || '#ffffff';
        const bgColor = site.color || '#4a6de5';
        const safeName = escapeHtml(site.name);
        const iconHtml = getSiteIconHtml(site);
        card.innerHTML = `<div class="website-icon" style="background-color:${escapeHtml(bgColor)};color:${escapeHtml(iconColor)}">${iconHtml}</div><div class="website-name">${safeName}</div><div class="website-desc">${escapeHtml(site.desc || '')}</div>`;
        websitesGrid.appendChild(card);
    });
    watchFaviconImages(websitesGrid);
}

function resetAddForm() {
    siteNameInput.value = '';
    siteUrlInput.value = '';
    siteDescInput.value = '';
    siteCategoryInput.value = '';
    populateCategorySelect('');
    selectedIcon = PRESET_ICONS[0];
    editingBaseIcon = '';
    editingSiteId = null;
    selectedIconColor = '#ffffff';
    selectedBgColor = '#4a6de5';
    cancelFaviconProbe();
    previewFavicon = { status: 'idle', url: '' };
    iconMode = 'favicon';
    syncColorUI();
    renderIconGrid();
    setIconMode('favicon', { silent: true });
    updateLivePreview();
    addSiteBtn.innerHTML = '<i class="fas fa-plus"></i> 添加网站';
    if (cancelEditBtn) cancelEditBtn.hidden = true;
}

/* 规范化网址：补全协议、转半角符号、校验主机名；返回 { url } 或 { error } */
function normalizeSiteUrl(raw) {
    let value = String(raw || '').trim();
    if (!value) return { error: '请输入网站网址' };
    value = value
        .replace(/[\u200B-\u200D\uFEFF]/g, '')
        .replace(/：/g, ':')
        .replace(/／/g, '/')
        .replace(/。/g, '.');

    if (/^\/\//.test(value)) value = 'https:' + value;

    if (!/^https?:\/\//i.test(value)) {
        const schemeWithSlashes = value.match(/^([a-z][a-z0-9+.-]*):\/\//i);
        if (schemeWithSlashes) {
            return { error: '仅支持 http:// 或 https:// 开头的网址' };
        }
        if (/^(javascript|data|vbscript|file|mailto|tel|about|blob|ftp):/i.test(value)) {
            return { error: '仅支持 http:// 或 https:// 开头的网址' };
        }
        value = 'https://' + value;
    }

    let url;
    try { url = new URL(value); } catch (e) { return { error: '请输入有效的网址' }; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return { error: '仅支持 http:// 或 https:// 开头的网址' };
    }
    if (!url.hostname) return { error: '请输入有效的网址' };

    const host = url.hostname;
    /* IDN 会被 URL 转成 punycode，合法主机名只应包含字母数字、点、连字符、下划线或 IPv6 方括号 */
    const isIpv6 = host.indexOf(':') !== -1 || /^\[/.test(host);
    if (!isIpv6 && !/^[a-z0-9._-]+$/i.test(host)) return { error: '请输入有效的网址' };
    const isLocal = host === 'localhost' || isIpv6 || /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host);
    if (!isLocal && host.indexOf('.') === -1) {
        return { error: '请输入完整的网址（如 https://example.com）' };
    }

    // 根路径去掉多余的结尾斜杠，保持与默认数据一致的写法
    let href = url.href;
    if (url.pathname === '/' && !url.search && !url.hash) href = href.replace(/\/$/, '');
    return { url: href };
}

/* 用于判重的宽松键：忽略协议差异、末尾斜杠、www 前缀、锚点，大小写不敏感 */
function getUrlCompareKey(rawUrl) {
    try {
        const u = new URL(String(rawUrl || '').trim());
        const host = u.hostname.toLowerCase().replace(/^www\./, '');
        const port = u.port ? ':' + u.port : '';
        const path = u.pathname.replace(/\/+$/, '').toLowerCase();
        return host + port + path + u.search;
    } catch (e) {
        return String(rawUrl || '').trim().toLowerCase();
    }
}

function generateCustomId() {
    let id;
    do {
        id = 'custom_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    } while (getAvailableWebsites().some(s => s.id === id) || customWebsites.some(s => s.id === id));
    return id;
}

function addOrEditCustomSite() {
    const name = siteNameInput.value.trim().replace(/\s+/g, ' ');
    const rawUrl = siteUrlInput.value.trim();
    const category = getSelectedCategory();
    const desc = siteDescInput.value.trim();

    if (!name) { showToast('请输入网站名称', 'error'); siteNameInput.focus(); return; }
    if (name.length > 30) { showToast('网站名称不能超过 30 个字符', 'error'); siteNameInput.focus(); return; }
    if (!rawUrl) { showToast('请输入网站网址', 'error'); siteUrlInput.focus(); return; }

    const parsed = normalizeSiteUrl(rawUrl);
    if (parsed.error) {
        showToast(parsed.error, 'error');
        siteUrlInput.focus();
        siteUrlInput.select();
        return;
    }
    const fullUrl = parsed.url;

    if (desc.length > 60) { showToast('网站描述不能超过 60 个字符', 'error'); siteDescInput.focus(); return; }
    if (category.length > 12) { showToast('分类名称不能超过 12 个字符', 'error'); siteCategoryInput.focus(); return; }

    const urlKey = getUrlCompareKey(fullUrl);
    const duplicate = getAvailableWebsites().find(site =>
        site.id !== editingSiteId && getUrlCompareKey(site.url) === urlKey
    );
    if (duplicate) {
        showToast(`该网址已存在（「${duplicate.name}」）`, 'error');
        siteUrlInput.focus();
        siteUrlInput.select();
        return;
    }

    const finalDesc = desc || '自定义网站';
    const finalIcon = selectedIcon ? selectedIcon.icon : (editingSiteId && editingBaseIcon ? editingBaseIcon : PRESET_ICONS[0].icon);

    if (editingSiteId) {
        const idx = customWebsites.findIndex(s => s.id === editingSiteId);
        if (idx === -1) {
            showToast('要编辑的网站已不存在，已退出编辑', 'error');
            resetAddForm();
            return;
        }
        customWebsites[idx] = {
            ...customWebsites[idx],
            name,
            url: fullUrl,
            category,
            desc: finalDesc,
            icon: finalIcon,
            iconMode: iconMode === 'favicon' ? 'favicon' : 'preset',
            image: customWebsites[idx].image || '',
            iconColor: selectedIconColor,
            color: selectedBgColor
        };
        pinnedSites = pinnedSites.map(s => s.id === editingSiteId ? { ...customWebsites[idx] } : s);
        saveCustom();
        savePinned();
        renderCategoryTabs();
        renderWebsites();
        renderQuickSites();
        resetAddForm();
        if (category !== currentCategory && category !== '全部') {
            currentCategory = category;
            renderCategoryTabs();
            renderWebsites();
        }
        showToast(`已更新「${name}」`, 'success');
        return;
    }

    const newSite = {
        id: generateCustomId(),
        name,
        url: fullUrl,
        category,
        desc: finalDesc,
        icon: finalIcon,
        iconMode: iconMode === 'favicon' ? 'favicon' : 'preset',
        iconColor: selectedIconColor,
        color: selectedBgColor,
        image: ''
    };
    customWebsites.push(newSite);
    saveCustom();
    renderCategoryTabs();
    renderWebsites();
    renderQuickSites();
    resetAddForm();
    if (category !== currentCategory && category !== '全部') {
        currentCategory = category;
        renderCategoryTabs();
        renderWebsites();
    }
    showToast(`已添加「${name}」到「${category}」`, 'success');
}

function initTheme() {
    // 深色模式已并入「背景效果」（深色 / WebGL 场景），这里只做首屏初始同步，避免闪烁
    if (localStorage.getItem('theme') === 'dark') document.body.classList.add('dark-mode');
}

function refreshPanelHeight() {
    if (customBody.classList.contains('collapsed')) return;
    customBody.style.maxHeight = 'none';
    const h = customBody.scrollHeight;
    customBody.style.maxHeight = (h > 0 ? h + 40 : 3000) + 'px';
}

function setPanelCollapsed(collapsed) {
    if (collapsed) {
        customBody.style.maxHeight = customBody.scrollHeight + 'px';
        requestAnimationFrame(() => { customBody.style.maxHeight = '0px'; });
        customBody.classList.add('collapsed');
        customHeader.classList.add('collapsed');
    } else {
        customBody.classList.remove('collapsed');
        customHeader.classList.remove('collapsed');
        refreshPanelHeight();
    }
    localStorage.setItem('panelCollapsed', collapsed ? 'true' : 'false');
}

function initCollapsiblePanel() {
    // 默认收起添加面板，保持页面留白；用户展开过之后会记住选择
    const collapsed = localStorage.getItem('panelCollapsed') !== 'false';
    customBody.classList.toggle('collapsed', collapsed);
    customHeader.classList.toggle('collapsed', collapsed);
    refreshPanelHeight();

    customHeader.addEventListener('click', (e) => {
        if (!e.target.closest('h3') && !e.target.closest('.toggle-icon') && e.target !== customHeader) return;
        setPanelCollapsed(!customBody.classList.contains('collapsed'));
    });

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(refreshPanelHeight, 150);
    });
}

function resetAllData() {
    if (!confirm('确定要重置所有数据吗？这将恢复默认网站列表，删除所有自定义网站。')) return;
    localStorage.removeItem('customWebsites');
    localStorage.removeItem('pinnedSites');
    localStorage.removeItem('deletedSites');
    localStorage.removeItem('dataVersion');
    showToast('数据已重置，页面即将刷新...', 'warning');
    setTimeout(() => location.reload(), 1200);
}

/* 首页紧贴模式：展开目录或使用搜索框时，Hero 收窄到顶部，避免中间大片空白和页面跳动 */
function updateHeroCompact() {
    const searchBarEl = document.getElementById('searchBar');
    const active = document.body.classList.contains('dir-open') ||
        (searchBarEl && searchBarEl.classList.contains('focused')) ||
        !!searchInput.value.trim();
    document.body.classList.toggle('hero-compact', active);
}

/* 首页式布局：分类标签与网站目录默认折叠，聚焦搜索框 / 点击按钮时展开 */
function initHomeDirectory() {
    const browseToggle = document.getElementById('browseToggle');
    const directory = document.getElementById('directory');
    if (!browseToggle || !directory) return;

    const label = browseToggle.querySelector('.browse-label');
    const isOpen = () => document.body.classList.contains('dir-open');

    function setDirOpen(open) {
        document.body.classList.toggle('dir-open', open);
        browseToggle.classList.toggle('open', open);
        browseToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (label) label.textContent = open ? '收起网站' : '更多网站';
        updateHeroCompact();
    }

    browseToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        setDirOpen(!isOpen());
    });

    document.addEventListener('pointerdown', (e) => {
        if (!isOpen()) return;
        if (e.target.closest('#directory') || e.target.closest('.search-container') || e.target.closest('#browseToggle') || e.target.closest('.context-menu') || e.target.closest('.quick-sites')) return;
        setDirOpen(false);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && isOpen()) setDirOpen(false);
    });

    window.__setHomeDirectoryOpen = setDirOpen;
}

function init() {
    initTheme();
    initSearchEngine();
    initIconPicker();
    resetAddForm();
    initCollapsiblePanel();
    initCategoryCombo();
    renderCategoryTabs();
    renderWebsites();
    renderQuickSites();
    initQuickReorder();
    renderPersonalWorks();
    initWorksToggle();
    initHomeDirectory();

    engineTrigger.addEventListener('click', (e) => { e.stopPropagation(); toggleEngineMenu(); });

    let searchDebounce;
    const searchBarEl = document.getElementById('searchBar');
    searchInput.addEventListener('input', () => {
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(() => renderSuggestions(searchInput.value), 120);
        if (window.__setHomeDirectoryOpen) {
            window.__setHomeDirectoryOpen(!searchInput.value.trim());
        }
        updateHeroCompact();
    });
    searchInput.addEventListener('focus', () => {
        searchBarEl.classList.add('focused');
        /* 聚焦时 Hero 会收窄并展开目录：若页面此前已向下滚动，
           立即回到顶部（不让滚动与收窄动画抢时间），避免搜索框被顶出画面上方 */
        if (window.scrollY > 1) window.scrollTo(0, 0);
        if (searchInput.value.trim()) renderSuggestions(searchInput.value);
        else if (window.__setHomeDirectoryOpen) window.__setHomeDirectoryOpen(true);
        updateHeroCompact();
    });
    searchInput.addEventListener('blur', () => {
        searchBarEl.classList.remove('focused');
        updateHeroCompact();
    });
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); activateSuggestion(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); highlightSuggestion(1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); highlightSuggestion(-1); }
        else if (e.key === 'Escape') { searchSuggestions.classList.remove('show'); closeEngineMenu(); }
    });

    clearSearchBtn.addEventListener('click', () => {
        searchInput.value = '';
        searchSuggestions.classList.remove('show');
        renderWebsites();
        searchInput.focus();
        if (window.__setHomeDirectoryOpen) window.__setHomeDirectoryOpen(true);
    });
    clearSearchBtn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            clearSearchBtn.click();
        }
    });

    searchSubmitBtn.addEventListener('click', () => {
        if (!searchInput.value.trim()) { searchInput.focus(); return; }
        activateSuggestion();
    });

    addSiteBtn.addEventListener('click', addOrEditCustomSite);
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', () => {
            resetAddForm();
            showToast('已取消编辑', 'info');
        });
    }
    [siteNameInput, siteUrlInput, siteDescInput].forEach(input => {
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.isComposing) {
                e.preventDefault();
                addOrEditCustomSite();
            }
        });
    });
    resetBtn.addEventListener('click', resetAllData);

    document.addEventListener('scroll', () => {
        searchSuggestions.classList.remove('show');
        closeEngineMenu();
    }, true);
}

document.addEventListener('DOMContentLoaded', init);
