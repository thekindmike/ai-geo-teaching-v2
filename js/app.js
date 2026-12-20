/* ==========================================================================
   AI地理教学网 · 主脚本（新版）
   变更要点：
   1. AI 调用修复：智谱端点必须带尾斜杠（不带尾斜杠时预检不返回 CORS 头，
      浏览器报 Failed to fetch）；默认使用内置密钥的智谱 AI 通道，另备免密钥兜底通道
   2. "资源搜索"导航标签删除，聚合搜索功能并入首页
   3. "分类浏览"导航标签删除，功能整合进"平台资源"页（首页"热门资源平台-查看全部"入口）
   4. 导航新增"AI地理实验教学平台"外链入口
   ========================================================================== */

(function () {
  'use strict';

  var DATA = window.SITE_DATA || {};
  var platforms = DATA.platforms || [];
  var resources = DATA.resources || [];
  var categories = DATA.categories || [];
  var resourceData = DATA.resourceData || {};
  var AI_SYSTEM_PROMPTS = DATA.AI_SYSTEM_PROMPTS || {};

  /* ---------- 工具函数 ---------- */

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(msg) {
    var wrap = document.getElementById('toastWrap');
    if (!wrap) return;
    var el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 2600);
  }

  /* ---------- 导航 ---------- */

  function showPage(id) {
    var pages = document.querySelectorAll('.page');
    for (var i = 0; i < pages.length; i++) pages[i].classList.remove('active');
    var target = document.getElementById('page-' + id);
    if (!target) return;
    target.classList.add('active');

    var tabs = document.querySelectorAll('.nav-tab[data-page]');
    for (var j = 0; j < tabs.length; j++) {
      tabs[j].classList.toggle('active', tabs[j].getAttribute('data-page') === id);
    }
    window.scrollTo(0, 0);
  }

  /* ---------- 聚合搜索（首页） ---------- */

  var engines = {
    quark: function (q) { return 'https://quark.sm.cn/s?q=' + encodeURIComponent(q + ' 地理 教学设计 课件 PPT'); },
    baidu: function (q) { return 'https://www.baidu.com/s?wd=' + encodeURIComponent(q + ' 地理 教学设计 课件 PPT'); },
    shenma: function (q) { return 'https://quark.sm.cn/s?q=' + encodeURIComponent(q + ' 地理教学设计 课件'); },
    bing: function (q) { return 'https://cn.bing.com/search?q=' + encodeURIComponent(q + ' 地理教学设计 PPT'); },
    sogou: function (q) { return 'https://www.sogou.com/web?query=' + encodeURIComponent(q + ' 地理教学设计 课件'); },
    so: function (q) { return 'https://www.so.com/s?q=' + encodeURIComponent(q + ' 地理教学设计 课件'); },
    toutiao: function (q) { return 'https://so.toutiao.com/search?keyword=' + encodeURIComponent(q + ' 地理教学设计'); },
    weixin: function (q) { return 'https://weixin.sogou.com/weixin?type=2&query=' + encodeURIComponent(q + ' 地理教学'); },
    douyin: function (q) { return 'https://www.douyin.com/search/' + encodeURIComponent(q + ' 地理教学'); },
    bilibili: function (q) { return 'https://search.bilibili.com/all?keyword=' + encodeURIComponent(q + ' 地理教学'); },
    doubao: function () { return 'https://www.doubao.com/chat/'; },
    qianwen: function (q) { return 'https://www.qianwen.com/qianwen?q=' + encodeURIComponent(q + ' 地理教学设计'); }
  };

  var ENGINE_LABELS = {
    quark: '夸克', baidu: '百度', shenma: '神马', bing: '必应', sogou: '搜狗',
    so: '360', toutiao: '头条', weixin: '微信', douyin: '抖音',
    bilibili: 'B站', doubao: '豆包AI', qianwen: '通义千问'
  };

  var currentEngine = 'quark';

  function selectEngine(el) {
    var tabs = document.querySelectorAll('.engine-tab');
    for (var i = 0; i < tabs.length; i++) tabs[i].classList.remove('active');
    el.classList.add('active');
    currentEngine = el.getAttribute('data-engine') || 'quark';
    var q = (document.getElementById('searchInput').value || '').trim();
    if (q) {
      window.open(engines[currentEngine](q), '_blank', 'noopener');
    }
  }

  function doSearch() {
    var input = document.getElementById('searchInput');
    var q = (input.value || '').trim();
    if (!q) { showToast('请输入搜索关键词'); input.focus(); return; }

    var url = engines[currentEngine](q);
    var box = document.getElementById('searchResults');
    var eq = encodeURIComponent(q);

    var directLinks = [
      ['📕 百度文库', 'https://wenku.baidu.com/search?word=' + eq],
      ['📚 学科网', 'https://www.zxxk.com/soft/search.aspx?keyword=' + eq],
      ['📖 21世纪教育网', 'https://www.21cnjy.com/search.php?keyword=' + eq],
      ['🏫 国家中小学智慧教育平台', 'https://basic.smartedu.cn/'],
      ['🏛️ 国家教育资源公共服务平台', 'https://www.eduyun.cn/'],
      ['🎬 优酷视频', 'https://www.youku.com/search_video/q_' + eq],
      ['🎬 腾讯视频', 'https://v.qq.com/x/search/?q=' + eq],
      ['🏛️ 中国知网', 'https://kns.cnki.net/kns8/defaultresult/index?classid=Y512511&kw=' + eq],
      ['📚 维普期刊', 'https://www.cqvip.com/'],
      ['📑 万方数据', 'https://www.wanfangdata.com.cn/'],
      ['🔍 掌桥科研', 'https://www.zhangqiaokeyan.com/ac_search.html'],
      ['📰 《地理教学》期刊', 'https://dljx.ecnu.edu.cn/CN/home']
    ];

    var html = '';
    html += '<div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:14px">';
    html += '<div style="font-weight:700;font-size:0.95rem">🔍 使用 <span style="color:var(--primary)">' + esc(ENGINE_LABELS[currentEngine] || currentEngine) + '</span> 搜索：<span style="color:var(--primary)">' + esc(q) + '</span></div>';
    html += '<a class="btn btn-outline btn-sm" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer">在新标签页查看结果 ↗</a>';
    html += '</div>';
    html += '<div style="font-size:0.85rem;color:var(--text-muted);margin-bottom:16px">💡 <b>搜索技巧：</b>添加 <code>filetype:ppt</code> 精确搜索 PPT；<code>filetype:doc</code> 搜索 Word；<code>filetype:pdf</code> 搜索 PDF。</div>';
    html += '<div style="font-weight:700;font-size:0.92rem;margin-bottom:10px">📚 教学资源平台（点击直达）：</div>';
    html += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px">';
    for (var i = 0; i < directLinks.length; i++) {
      html += '<a class="fallback-link" href="' + esc(directLinks[i][1]) + '" target="_blank" rel="noopener noreferrer">' + esc(directLinks[i][0]) + '</a>';
    }
    html += '</div>';
    box.innerHTML = html;

    window.open(url, '_blank', 'noopener');
  }

  function heroSearch() {
    var hero = document.getElementById('heroSearchInput');
    var q = (hero.value || '').trim();
    if (!q) { showToast('请输入搜索关键词'); hero.focus(); return; }
    var input = document.getElementById('searchInput');
    input.value = q;
    var box = document.getElementById('homeSearchBox');
    if (box && box.scrollIntoView) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    doSearch();
  }

  function quickSearch(q) {
    document.getElementById('heroSearchInput').value = q;
    heroSearch();
  }

  /* ---------- 平台资源 + 分类浏览（整合页） ---------- */

  var PLATFORM_GROUPS = [
    { key: 'all', label: '全部（' + platforms.length + '）' },
    { key: 'site', label: '教学资源平台' },
    { key: 'journal', label: '学术期刊' },
    { key: 'textbook', label: '教材出版' }
  ];
  var currentPlatformGroup = 'all';

  function platformGroupOf(p) {
    var n = p.name;
    if (/教材|出版|地图出版社/.test(n)) return 'textbook';
    if (/期刊|学报|《|研究|科学|地理科学|经济地理|人文地理|干旱区|山地|海洋|资源科学/.test(n)) return 'journal';
    return 'site';
  }

  function renderPlatforms(container, list) {
    if (!container) return;
    if (!list.length) {
      container.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--text-muted)">该分类下暂无平台</div>';
      return;
    }
    container.innerHTML = list.map(function (p) {
      var links = (p.links || []).map(function (l) {
        return '<a class="platform-link" href="' + esc(l.url) + '" target="_blank" rel="noopener noreferrer">' + esc(l.text) + '</a>';
      }).join('');
      return '' +
        '<div class="platform-card">' +
          '<span class="platform-badge ' + esc(p.badgeClass) + '">' + esc(p.badge) + '</span>' +
          '<div class="platform-card-head">' +
            '<div class="platform-logo" style="background:' + esc(p.color) + '">' + esc(p.icon) + '</div>' +
            '<div class="platform-name">' + esc(p.name) + '</div>' +
          '</div>' +
          '<div class="platform-desc">' + esc(p.desc) + '</div>' +
          '<div class="platform-links">' + links + '</div>' +
        '</div>';
    }).join('');
  }

  function renderPlatformFilterBar() {
    var bar = document.getElementById('platformFilterBar');
    if (!bar) return;
    bar.innerHTML = PLATFORM_GROUPS.map(function (g) {
      return '<button class="platform-filter-chip' + (g.key === currentPlatformGroup ? ' active' : '') + '" onclick="filterPlatformGroup(\'' + g.key + '\')">' + esc(g.label) + '</button>';
    }).join('');
  }

  function filterPlatformGroup(key) {
    currentPlatformGroup = key;
    renderPlatformFilterBar();
    var list = key === 'all' ? platforms : platforms.filter(function (p) { return platformGroupOf(p) === key; });
    renderPlatforms(document.getElementById('allPlatforms'), list);
  }

  var currentCategory = '全部';

  function renderCategories() {
    var tabs = document.getElementById('categoryTabs');
    if (!tabs) return;
    tabs.innerHTML = categories.map(function (c) {
      return '<button class="cat-tab' + (c.name === currentCategory ? ' active' : '') + '" onclick="filterCategory(\'' + esc(c.name) + '\')">' + esc(c.icon) + ' ' + esc(c.name) + '</button>';
    }).join('');
    renderBrowseResources();
  }

  function filterCategory(name) {
    currentCategory = name;
    renderCategories();
  }

  function getTypeGradient(type) {
    var map = {
      ppt: '#dbeafe, #bfdbfe',
      doc: '#fce7f3, #fbcfe8',
      video: '#ede9fe, #ddd6fe',
      plan: '#d1fae5, #a7f3d0'
    };
    return map[type] || '#f1f5f9, #e2e8f0';
  }

  var TYPE_META = {
    ppt: ['PPT课件', 'type-ppt'],
    doc: ['Word文档', 'type-doc'],
    video: ['视频资源', 'type-video'],
    plan: ['教学设计', 'type-plan']
  };

  function renderBrowseResources() {
    var grid = document.getElementById('resourceGrid');
    if (!grid) return;
    var list = currentCategory === '全部'
      ? resources
      : resources.filter(function (r) { return r.category === currentCategory; });

    if (!list.length) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-muted)">' +
        '<div style="font-size:2.5rem;margin-bottom:8px">📭</div>' +
        '<div>该分类暂无精选资源，可使用首页搜索功能查找更多</div></div>';
      return;
    }

    grid.innerHTML = list.map(function (r) {
      var meta = TYPE_META[r.type] || ['资源', 'type-plan'];
      var tags = (r.tags || []).map(function (t) {
        return '<span style="padding:2px 8px;background:var(--bg);border-radius:6px;font-size:0.72rem;color:var(--text-muted)">' + esc(t) + '</span>';
      }).join('');
      return '' +
        '<div class="resource-card" onclick="openResource(\'' + esc(r.id) + '\')">' +
          '<div class="resource-thumb" style="background:linear-gradient(135deg,' + getTypeGradient(r.type) + ')">' +
            '<span style="position:absolute;top:10px;left:10px" class="resource-type-badge ' + meta[1] + '">' + meta[0] + '</span>' +
            (r.hot ? '<span style="position:absolute;top:10px;right:10px;font-size:0.72rem;background:#ef4444;color:#fff;padding:2px 8px;border-radius:999px;font-weight:700">热门</span>' : '') +
          '</div>' +
          '<div class="resource-info">' +
            '<div class="resource-title">' + esc(r.title) + '</div>' +
            '<div class="resource-meta"><span class="resource-source">' + esc(r.source) + '</span> · ' + esc(r.category) + '</div>' +
            '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:8px">' + tags + '</div>' +
          '</div>' +
        '</div>';
    }).join('');
  }

  function openResource(id) {
    var r = null;
    for (var i = 0; i < resources.length; i++) {
      if (resources[i].id === id) { r = resources[i]; break; }
    }
    if (!r) return;

    document.getElementById('modalTitle').textContent = r.title;
    document.getElementById('modalMeta').innerHTML =
      '📂 ' + esc(r.category) + ' | 🏷 ' + esc((r.tags || []).join('、')) + ' | 来源：' + esc(r.source);

    var kw = (r.keywords || '').split(/\s+/).filter(Boolean).map(function (k) {
      return '<span style="padding:3px 10px;background:var(--bg);border-radius:6px;font-size:0.78rem;color:var(--text-muted)">' + esc(k) + '</span>';
    }).join('');

    var eq = encodeURIComponent(r.keywords || r.title);
    var searchLinks = [
      ['📕 百度文库', 'https://wenku.baidu.com/search?word=' + eq],
      ['📚 学科网', 'https://www.zxxk.com/soft/search.aspx?keyword=' + eq],
      ['📖 21世纪教育网', 'https://www.21cnjy.com/search.php?keyword=' + eq],
      ['🏫 国家中小学智慧教育平台', 'https://basic.smartedu.cn/'],
      ['🔎 百度搜索', 'https://www.baidu.com/s?wd=' + eq],
      ['🌐 必应搜索', 'https://cn.bing.com/search?q=' + eq]
    ].map(function (l) {
      return '<a class="fallback-link" href="' + esc(l[1]) + '" target="_blank" rel="noopener noreferrer">' + esc(l[0]) + '</a>';
    }).join('');

    document.getElementById('modalBody').innerHTML =
      '<div style="margin-bottom:20px">' +
        '<div style="font-size:0.88rem;font-weight:700;color:var(--primary);margin-bottom:6px">📝 资源简介</div>' +
        '<div style="font-size:0.88rem;color:var(--text-muted);line-height:1.7">' + esc(r.desc) + '</div>' +
      '</div>' +
      '<div style="margin-bottom:20px">' +
        '<div style="font-size:0.88rem;font-weight:700;color:var(--primary);margin-bottom:6px">🏷 关键词</div>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap">' + kw + '</div>' +
      '</div>' +
      '<div>' +
        '<div style="font-size:0.88rem;font-weight:700;color:var(--primary);margin-bottom:10px">🔗 在以下平台搜索此资源（点击直接跳转）：</div>' +
        '<div class="fallback-links" style="justify-content:flex-start">' + searchLinks + '</div>' +
        '<div class="link-note">说明：本站不直接托管第三方资源，点击后将在新标签页打开对应平台，请注意甄别资源的版权与适用性。</div>' +
      '</div>';

    document.getElementById('modalFooter').innerHTML =
      '<button class="btn btn-outline btn-sm" onclick="closeResModal()">关闭</button>';

    document.getElementById('resModal').classList.add('open');
  }

  function closeResModal() {
    document.getElementById('resModal').classList.remove('open');
  }

  /* ---------- 精选资源（按册章节） ---------- */

  function renderGradeResources(gradeKey) {
    var data = resourceData[gradeKey];
    var wrap = document.getElementById('gradeContainers');
    if (!data || !wrap) return;

    var tabs = document.querySelectorAll('.grade-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('active', tabs[i].getAttribute('data-grade') === gradeKey);
    }

    var isSenior = gradeKey.indexOf('bixiu') === 0;
    var seg = isSenior ? 'gaozhongdili' : 'chuzhongdili';

    var html = '';
    data.chapters.forEach(function (ch) {
      var rows = ch.lessons.map(function (ls) {
        var base = 'https://www.renjiaoshe.com/' + seg + '/' + data.base + '/' + ls.id + '.html';
        return '' +
          '<div class="resource-row">' +
            '<div class="resource-name">' + esc(ls.name) + '</div>' +
            '<div class="resource-links">' +
              '<a class="res-link res-link-kj" href="' + esc(base) + '" target="_blank" rel="noopener noreferrer">📊 课件</a>' +
              '<a class="res-link res-link-ja" href="' + esc(base) + '" target="_blank" rel="noopener noreferrer">📝 教案</a>' +
              '<a class="res-link res-link-xa" href="' + esc(base) + '" target="_blank" rel="noopener noreferrer">📋 学案</a>' +
            '</div>' +
          '</div>';
      }).join('');
      html += '' +
        '<div class="resource-chapter">' +
          '<div class="chapter-header" onclick="toggleChapter(this)">' +
            '<span class="chapter-arrow">▶</span> ' + esc(ch.title) +
            '<span style="margin-left:auto;font-size:0.75rem;color:var(--text-muted);font-weight:400">' + ch.lessons.length + ' 课</span>' +
          '</div>' +
          '<div class="chapter-body">' + rows + '</div>' +
        '</div>';
    });
    wrap.innerHTML = html;
  }

  function showGrade(gradeKey) {
    renderGradeResources(gradeKey);
  }

  function toggleChapter(el) {
    el.classList.toggle('open');
    if (el.nextElementSibling) el.nextElementSibling.classList.toggle('open');
  }

  /* ---------- 我的上传（IndexedDB） ---------- */

  var DB_NAME = 'geo_teaching_files_v2';
  var STORE = 'files';
  var dbInstance = null;

  function initDB() {
    return new Promise(function (resolve, reject) {
      if (dbInstance) return resolve(dbInstance);
      if (!window.indexedDB) return reject(new Error('当前浏览器不支持 IndexedDB'));
      var req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(STORE)) {
          db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        }
      };
      req.onsuccess = function (e) { dbInstance = e.target.result; resolve(dbInstance); };
      req.onerror = function () { reject(req.error || new Error('数据库打开失败')); };
    });
  }

  function saveFile(file) {
    return initDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        var store = tx.objectStore(STORE);
        var rec = {
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
          date: Date.now(),
          blob: file
        };
        var r = store.add(rec);
        r.onsuccess = function () { resolve(r.result); };
        r.onerror = function () { reject(r.error); };
      });
    });
  }

  function getAllFiles() {
    return initDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readonly');
        var r = tx.objectStore(STORE).getAll();
        r.onsuccess = function () { resolve(r.result || []); };
        r.onerror = function () { reject(r.error); };
      });
    });
  }

  function deleteFile(id) {
    return initDB().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(STORE, 'readwrite');
        var r = tx.objectStore(STORE).delete(id);
        r.onsuccess = function () { resolve(); };
        r.onerror = function () { reject(r.error); };
      });
    });
  }

  function getFileIcon(name) {
    var ext = (name.split('.').pop() || '').toLowerCase();
    if (['pdf'].indexOf(ext) >= 0) return '📕';
    if (['doc', 'docx'].indexOf(ext) >= 0) return '📘';
    if (['xls', 'xlsx', 'csv'].indexOf(ext) >= 0) return '📗';
    if (['ppt', 'pptx'].indexOf(ext) >= 0) return '📙';
    if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'tif', 'tiff'].indexOf(ext) >= 0) return '🖼️';
    if (['zip', 'rar', '7z'].indexOf(ext) >= 0) return '🗜️';
    if (['mp4', 'avi', 'mov', 'wmv'].indexOf(ext) >= 0) return '🎬';
    if (['mp3', 'wav', 'm4a'].indexOf(ext) >= 0) return '🎵';
    return '📄';
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / 1024 / 1024).toFixed(2) + ' MB';
  }

  function formatDate(ts) {
    var d = new Date(ts);
    function p(n) { return n < 10 ? '0' + n : '' + n; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function renderFileList() {
    var list = document.getElementById('fileList');
    if (!list) return;
    getAllFiles().then(function (files) {
      if (!files.length) {
        list.innerHTML = '<div class="file-empty"><div class="file-empty-icon">📂</div><div>还没有上传任何文件</div></div>';
        return;
      }
      files.sort(function (a, b) { return b.date - a.date; });
      list.innerHTML = files.map(function (f) {
        return '' +
          '<div class="file-item">' +
            '<div class="file-icon">' + getFileIcon(f.name) + '</div>' +
            '<div class="file-info">' +
              '<div class="file-name" title="' + esc(f.name) + '">' + esc(f.name) + '</div>' +
              '<div class="file-meta">' + formatSize(f.size) + ' · ' + formatDate(f.date) + '</div>' +
            '</div>' +
            '<div class="file-actions">' +
              '<button class="btn btn-outline btn-sm" onclick="downloadFile(' + f.id + ')">⬇️ 下载</button>' +
              '<button class="btn btn-outline btn-sm" onclick="removeFile(' + f.id + ')">🗑️ 删除</button>' +
            '</div>' +
          '</div>';
      }).join('');
    }).catch(function (err) {
      list.innerHTML = '<div class="file-empty"><div class="file-empty-icon">⚠️</div><div>读取本地文件失败：' + esc(err.message) + '</div></div>';
    });
  }

  function downloadFile(id) {
    getAllFiles().then(function (files) {
      var f = null;
      for (var i = 0; i < files.length; i++) { if (files[i].id === id) { f = files[i]; break; } }
      if (!f) { showToast('文件不存在'); return; }
      var url = URL.createObjectURL(f.blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = f.name;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    }).catch(function (err) { showToast('下载失败：' + err.message); });
  }

  function removeFile(id) {
    if (!window.confirm('确认删除该文件？删除后无法恢复。')) return;
    deleteFile(id).then(function () {
      showToast('已删除');
      renderFileList();
    }).catch(function (err) { showToast('删除失败：' + err.message); });
  }

  function exportAllFiles() {
    getAllFiles().then(function (files) {
      if (!files.length) { showToast('没有可导出的文件'); return; }
      files.forEach(function (f, idx) {
        setTimeout(function () {
          var url = URL.createObjectURL(f.blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = f.name;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        }, idx * 400);
      });
      showToast('正在导出 ' + files.length + ' 个文件');
    }).catch(function (err) { showToast('导出失败：' + err.message); });
  }

  function handleFiles(fileList) {
    if (!fileList || !fileList.length) return;
    var arr = Array.prototype.slice.call(fileList);
    var oversize = arr.filter(function (f) { return f.size > 50 * 1024 * 1024; });
    if (oversize.length) {
      showToast('有 ' + oversize.length + ' 个文件超过 50MB，已跳过');
      arr = arr.filter(function (f) { return f.size <= 50 * 1024 * 1024; });
    }
    if (!arr.length) return;

    var done = 0, failed = 0;
    arr.forEach(function (f) {
      saveFile(f).then(function () {
        done++;
        if (done + failed === arr.length) {
          showToast('上传完成：成功 ' + done + ' 个' + (failed ? '，失败 ' + failed + ' 个' : ''));
          renderFileList();
        }
      }).catch(function () {
        failed++;
        if (done + failed === arr.length) {
          showToast('上传完成：成功 ' + done + ' 个，失败 ' + failed + ' 个');
          renderFileList();
        }
      });
    });
  }

  function initUpload() {
    var zone = document.getElementById('uploadZone');
    var input = document.getElementById('fileInput');
    if (!zone || !input) return;

    zone.addEventListener('click', function () { input.click(); });
    input.addEventListener('change', function (e) {
      handleFiles(e.target.files);
      input.value = '';
    });
    zone.addEventListener('dragover', function (e) { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', function () { zone.classList.remove('dragover'); });
    zone.addEventListener('drop', function (e) {
      e.preventDefault();
      zone.classList.remove('dragover');
      handleFiles(e.dataTransfer.files);
    });

    renderFileList();
  }

  /* ---------- AI 通道 ---------- */

  /*
   * 智谱开放平台端点。
   * 关键点：路径末尾的斜杠不可省略。
   * 智谱对「不带尾斜杠」的路径不返回 Access-Control-Allow-Origin 预检响应头，
   * 浏览器会在 OPTIONS 预检阶段直接阻断请求，表现为 "Failed to fetch"；
   * 「带尾斜杠」的路径会正常返回完整 CORS 头，可直接从浏览器调用。
   */
  var ZHIPU_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions/';

  /* 站内内置的智谱密钥（GLM-4-Flash / GLM-4V-Flash 均为智谱免费模型） */
  var ZHIPU_BUILTIN_KEY = '7af324b619574e4182e1dcf6e40ea8e1.9oNIvJWhLfv1ic7Z';

  var AI_CHANNELS = {
    zhipu: {
      name: '智谱 AI',
      type: 'builtin',
      url: ZHIPU_URL,
      builtinKey: ZHIPU_BUILTIN_KEY,
      helpUrl: 'https://open.bigmodel.cn/usercenter/apikeys',
      helpLabel: '→ 智谱开放平台（可换成自己的密钥）',
      models: [
        { value: 'glm-4-flash', label: 'GLM-4-Flash（免费 · 快速 · 推荐）' },
        { value: 'glm-z1-flash', label: 'GLM-Z1-Flash（免费 · 深度推理）' }
      ],
      visionModel: 'glm-4v-flash',
      vision: true
    },
    pollinations: {
      name: 'Pollinations（备用）',
      type: 'free',
      url: 'https://text.pollinations.ai/openai',
      helpUrl: 'https://pollinations.ai/',
      helpLabel: '→ Pollinations 官网',
      models: [
        { value: 'openai-fast', label: 'OpenAI-Fast（免费 · 免密钥 · 仅文本）' }
      ],
      visionModel: '',
      vision: false
    },
    siliconflow: {
      name: '硅基流动 SiliconFlow',
      type: 'direct',
      url: 'https://api.siliconflow.cn/v1/chat/completions',
      helpUrl: 'https://cloud.siliconflow.cn/account/ak',
      helpLabel: '→ 硅基流动获取密钥',
      models: [
        { value: 'Qwen/Qwen2.5-7B-Instruct', label: 'Qwen2.5-7B（免费 · 中文强）' },
        { value: 'Qwen/Qwen3-8B', label: 'Qwen3-8B（免费 · 推荐）' }
      ],
      visionModel: 'Qwen/Qwen2.5-VL-7B-Instruct',
      vision: true
    },
    aliyun: {
      name: '阿里云 DashScope',
      type: 'direct',
      url: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
      helpUrl: 'https://dashscope.console.aliyun.com/',
      helpLabel: '→ 阿里云 DashScope 获取密钥',
      models: [
        { value: 'qwen-turbo', label: 'Qwen-Turbo（快速 · 低价）' },
        { value: 'qwen-plus', label: 'Qwen-Plus（均衡）' }
      ],
      visionModel: 'qwen-vl-max',
      vision: true
    }
  };

  var DEFAULT_CHANNEL = 'zhipu';

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* 忽略 */ } }

  function channelNeedsKey(ch) { return ch.type === 'direct'; }

  function channelReady(id) {
    var ch = AI_CHANNELS[id];
    if (!ch) return false;
    if (ch.type === 'builtin' || ch.type === 'free') return true;
    var k = (document.getElementById('aiApiKey').value || lsGet('geo_ai_key_' + id) || '').trim();
    return !!k;
  }

  function switchAIProvider() {
    var id = document.getElementById('aiProvider').value;
    var ch = AI_CHANNELS[id];
    if (!ch) return;
    lsSet('geo_ai_channel', id);

    var keyGroup = document.getElementById('aiKeyGroup');
    var keyInput = document.getElementById('aiApiKey');
    var helpLink = document.getElementById('aiKeyHelpLink');
    if (channelNeedsKey(ch)) {
      keyGroup.style.display = '';
      keyInput.value = lsGet('geo_ai_key_' + id) || '';
      if (helpLink) { helpLink.href = ch.helpUrl; helpLink.textContent = ch.helpLabel; }
    } else {
      keyGroup.style.display = 'none';
    }

    var sel = document.getElementById('aiModel');
    sel.innerHTML = '';
    ch.models.forEach(function (m) {
      var o = document.createElement('option');
      o.value = m.value;
      o.textContent = m.label;
      sel.appendChild(o);
    });
    var saved = lsGet('geo_ai_model_' + id);
    if (saved) {
      for (var i = 0; i < sel.options.length; i++) {
        if (sel.options[i].value === saved) { sel.value = saved; break; }
      }
    }

    var note = document.getElementById('aiProxyNote');
    if (note) note.innerHTML = channelNoteHTML(id, ch);
    updateAIStatus();
  }

  function channelNoteHTML(id, ch) {
    if (ch.type === 'builtin') {
      return '💡 <strong>当前使用智谱 AI（站内内置密钥）</strong><br>' +
        '· 开箱即用，无需填写任何密钥<br>' +
        '· 文本任务默认 GLM-4-Flash，阅卷识图自动使用 GLM-4V-Flash，均为免费模型<br>' +
        '· 密钥由浏览器直连智谱开放平台调用，不经过第三方中转<br>' +
        '· 如需更高配额，可在下方切换为自备密钥通道';
    }
    if (ch.type === 'free') {
      return '💡 <strong>当前使用 Pollinations 备用通道</strong><br>' +
        '· 完全免密钥，作为智谱不可用时的兜底方案<br>' +
        '· 仅支持文本对话，<strong>不支持图片识别</strong>（AI 阅卷不可用）<br>' +
        '· 免费额度有限制（约 45 秒 1 次），高峰期可能排队';
    }
    return '💡 <strong>当前使用 ' + esc(ch.name) + '</strong><br>' +
      '· 需自行填写 API 密钥，密钥仅保存在本机浏览器<br>' +
      '· 支持文本对话与图片识别（AI 阅卷）<br>' +
      '· 密钥获取入口见下方链接';
  }

  function updateAIStatus() {
    var id = document.getElementById('aiProvider').value;
    var ch = AI_CHANNELS[id];
    var st = document.getElementById('aiStatus');
    if (!ch || !st) return;
    if (channelReady(id)) {
      st.textContent = '✅ ' + ch.name + ' 就绪';
      st.className = 'ai-status ok';
    } else {
      st.textContent = '⚙️ 待填写 API 密钥';
      st.className = 'ai-status err';
    }
  }

  function saveAISettings() {
    var id = document.getElementById('aiProvider').value;
    lsSet('geo_ai_model_' + id, document.getElementById('aiModel').value);
    if (AI_CHANNELS[id] && channelNeedsKey(AI_CHANNELS[id])) {
      lsSet('geo_ai_key_' + id, (document.getElementById('aiApiKey').value || '').trim());
    }
    updateAIStatus();
  }

  /* 统一调用入口：builtin（内置密钥）/ free（免密钥）/ direct（自备密钥） */
  function callAI(channelId, model, messages, opts) {
    opts = opts || {};
    var ch = AI_CHANNELS[channelId] || AI_CHANNELS[DEFAULT_CHANNEL];

    var key = '';
    if (ch.type === 'builtin') {
      key = ch.builtinKey;
    } else if (ch.type === 'direct') {
      key = (document.getElementById('aiApiKey').value || lsGet('geo_ai_key_' + channelId) || '').trim();
      if (!key) return Promise.reject(new Error('请先填写 ' + ch.name + ' 的 API 密钥'));
    }

    var headers = { 'Content-Type': 'application/json' };
    if (key) headers['Authorization'] = 'Bearer ' + key;

    return fetch(ch.url, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify({
        model: model,
        messages: messages,
        temperature: typeof opts.temperature === 'number' ? opts.temperature : 0.7,
        max_tokens: typeof opts.max_tokens === 'number' ? opts.max_tokens : 1024
      })
    }).then(function (r) {
      return r.text().then(function (raw) {
        var j = {};
        try { j = JSON.parse(raw); } catch (e) { /* 非 JSON 响应 */ }
        if (!r.ok) {
          var msg = (j.error && (j.error.message || j.error)) || j.message || ('HTTP ' + r.status);
          if (r.status === 429) msg = '请求过于频繁或额度已用尽（' + msg + '），请稍后重试或切换通道';
          throw new Error(typeof msg === 'string' ? msg : JSON.stringify(msg));
        }
        var c = j.choices && j.choices[0] && j.choices[0].message;
        if (!c || !c.content) throw new Error('服务未返回有效内容');
        return c.content;
      });
    });
  }

  /* ---------- AI 助手 ---------- */

  var aiMode = 'design';
  var aiConversation = [];

  function setAIMode(btn, mode) {
    aiMode = mode;
    var btns = document.querySelectorAll('.ai-quick-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.remove('active');
    if (btn) btn.classList.add('active');
  }

  function renderMarkdownLite(text) {
    var s = esc(text);
    s = s.replace(/^### (.+)$/gm, '<h3>$1</h3>')
         .replace(/^## (.+)$/gm, '<h2>$1</h2>')
         .replace(/^# (.+)$/gm, '<h1>$1</h1>')
         .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
         .replace(/\n\n/g, '</p><p>')
         .replace(/\n/g, '<br>');
    s = '<p>' + s + '</p>';
    s = s.replace(/<p><\/p>/g, '<br>');
    return s;
  }

  function addAIMessage(role, text) {
    var box = document.getElementById('aiMessages');
    var el = document.createElement('div');
    el.className = 'ai-msg ' + role;
    el.innerHTML = renderMarkdownLite(text);
    box.appendChild(el);
    box.scrollTop = box.scrollHeight;
  }

  function clearAIChat() {
    aiConversation = [];
    document.getElementById('aiMessages').innerHTML =
      '<div class="ai-msg ai">👋 对话已清空。请选择下方功能，或直接输入你的需求。</div>';
  }

  function sendAIMessage() {
    var input = document.getElementById('aiInput');
    var btn = document.getElementById('aiSendBtn');
    var text = (input.value || '').trim();
    if (!text) return;

    var channelId = document.getElementById('aiProvider').value;
    var ch = AI_CHANNELS[channelId] || AI_CHANNELS[DEFAULT_CHANNEL];
    if (!channelReady(channelId)) {
      addAIMessage('ai error', '⚠️ 当前通道需要 API 密钥。请在右侧填写，或切换回「智谱 AI（内置密钥 · 免配置）」。');
      return;
    }

    var model = document.getElementById('aiModel').value;
    addAIMessage('user', text);
    input.value = '';
    input.style.height = 'auto';
    btn.disabled = true;

    var status = document.getElementById('aiStatus');
    status.textContent = '⏳ AI 思考中...';
    status.className = 'ai-status ok';

    var box = document.getElementById('aiMessages');
    var typing = document.createElement('div');
    typing.className = 'ai-typing';
    typing.id = 'aiTyping';
    typing.innerHTML = '<span></span><span></span><span></span>';
    box.appendChild(typing);
    box.scrollTop = box.scrollHeight;

    var sys = AI_SYSTEM_PROMPTS[aiMode] || AI_SYSTEM_PROMPTS.design || '你是一位资深的地理教学专家。';
    var messages = [{ role: 'system', content: sys }]
      .concat(aiConversation.slice(-6))
      .concat([{ role: 'user', content: text }]);

    callAI(channelId, model, messages, { temperature: 0.7, max_tokens: 2048 })
      .then(function (content) {
        var t = document.getElementById('aiTyping');
        if (t) t.remove();
        aiConversation.push({ role: 'user', content: text });
        aiConversation.push({ role: 'assistant', content: content });
        addAIMessage('ai', content);
        updateAIStatus();
      })
      .catch(function (err) {
        var t = document.getElementById('aiTyping');
        if (t) t.remove();
        addAIMessage('ai error',
          '❌ 请求失败：' + err.message +
          '\n\n可能原因：\n1. 网络异常或大模型服务繁忙，可稍后重试\n2. 自备密钥无效或额度不足\n3. 当前模型暂不可用，可在右侧切换模型或通道（推荐「智谱 AI」内置通道）');
        status.textContent = '❌ 连接失败';
        status.className = 'ai-status err';
      })
      .then(function () {
        btn.disabled = false;
        input.focus();
      });
  }

  /* ---------- AI 改卷 ---------- */

  var gradingImages = [];
  var gradingAbortController = null;
  var lastGradingResults = null;
  var lastGradingMaxScore = 100;

  function switchGradingProvider() {
    var id = document.getElementById('gradingProvider').value;
    var ch = AI_CHANNELS[id] || AI_CHANNELS[DEFAULT_CHANNEL];
    var group = document.getElementById('gradingKeyGroup');
    var input = document.getElementById('gradingApiKey');
    if (channelNeedsKey(ch)) {
      group.style.display = '';
      input.value = lsGet('geo_ai_key_' + id) || '';
    } else {
      group.style.display = 'none';
    }
    lsSet('geo_grading_channel', id);
  }

  function saveGradingApiKey() {
    var id = document.getElementById('gradingProvider').value;
    lsSet('geo_ai_key_' + id, (document.getElementById('gradingApiKey').value || '').trim());
  }

  function triggerGradingUpload() {
    document.getElementById('gradingFileInput').click();
  }

  function updateGradingStatus(state, text) {
    var el = document.getElementById('gradingStatus');
    if (!el) return;
    el.className = 'grading-status ' + state;
    el.textContent = text;
  }

  function isTiffFile(file) {
    return /tiff?/i.test(file.type) || /\.tiff?$/i.test(file.name || '');
  }

  function decodeTiffToDataUrl(file) {
    return new Promise(function (resolve, reject) {
      if (!window.UTIF) return reject(new Error('TIF 解码库未加载'));
      var reader = new FileReader();
      reader.onload = function (e) {
        try {
          var buf = e.target.result;
          var ifds = UTIF.decode(buf);
          UTIF.decodeImage(buf, ifds[0]);
          var rgba = UTIF.toRGBA8(ifds[0]);
          var c = document.createElement('canvas');
          c.width = ifds[0].width;
          c.height = ifds[0].height;
          var ctx = c.getContext('2d');
          var img = ctx.createImageData(c.width, c.height);
          img.data.set(rgba);
          ctx.putImageData(img, 0, 0);
          resolve(c.toDataURL('image/png'));
        } catch (err) { reject(err); }
      };
      reader.onerror = function () { reject(new Error('文件读取失败')); };
      reader.readAsArrayBuffer(file);
    });
  }

  function fileToDataUrl(file) {
    if (isTiffFile(file)) return decodeTiffToDataUrl(file);
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function (e) { resolve(e.target.result); };
      reader.onerror = function () { reject(new Error('文件读取失败')); };
      reader.readAsDataURL(file);
    });
  }

  function handleGradingImage(event) {
    addGradingFiles(event.target.files);
    event.target.value = '';
  }

  function handleGradingDrop(event) {
    event.preventDefault();
    document.getElementById('gradingImageArea').classList.remove('dropzone');
    if (event.dataTransfer && event.dataTransfer.files) addGradingFiles(event.dataTransfer.files);
  }

  function addGradingFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []);
    var images = files.filter(function (f) {
      return /^image\//i.test(f.type) || isTiffFile(f);
    });
    if (!images.length) {
      showToast('请选择图片格式的答题卡截图');
      return;
    }
    images.forEach(function (f) {
      var item = { name: f.name, size: f.size, dataUrl: null, error: null };
      gradingImages.push(item);
      fileToDataUrl(f).then(function (url) {
        item.dataUrl = url;
        renderGradingThumbs();
      }).catch(function (err) {
        item.error = err.message || '图片解析失败';
        renderGradingThumbs();
      });
    });
    renderGradingThumbs();
  }

  function renderGradingThumbs() {
    var grid = document.getElementById('gradingThumbGrid');
    var ph = document.getElementById('gradingPlaceholder');
    var count = document.getElementById('gradingImgCount');
    var clearBtn = document.getElementById('btnClearImages');
    if (!grid) return;

    if (!gradingImages.length) {
      grid.innerHTML = '';
      ph.style.display = '';
      count.textContent = '';
      clearBtn.style.display = 'none';
      return;
    }

    ph.style.display = 'none';
    clearBtn.style.display = '';
    count.textContent = '（共 ' + gradingImages.length + ' 张）';

    grid.innerHTML = gradingImages.map(function (img, i) {
      var body = img.error
        ? '<div style="padding:8px;font-size:0.7rem;color:#dc2626;text-align:center">⚠️ ' + esc(img.error) + '</div>'
        : (img.dataUrl
            ? '<img src="' + img.dataUrl + '" alt="' + esc(img.name) + '">'
            : '<div style="padding:18px;font-size:0.72rem;color:var(--text-muted);text-align:center">⏳ 读取中…</div>');
      return '' +
        '<div class="grading-thumb-item">' +
          body +
          '<button class="grading-thumb-remove" onclick="removeGradingImage(' + i + ')" title="移除">✕</button>' +
          '<div style="font-size:0.68rem;color:var(--text-muted);padding:4px 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(img.name) + '</div>' +
        '</div>';
    }).join('');
  }

  function removeGradingImage(idx) {
    gradingImages.splice(idx, 1);
    renderGradingThumbs();
  }

  function clearGradingImages() {
    if (!gradingImages.length) return;
    if (!window.confirm('确认清空全部 ' + gradingImages.length + ' 张截图？')) return;
    gradingImages = [];
    renderGradingThumbs();
    updateGradingStatus('idle', '⏸️ 就绪 · 请添加学生答案截图');
  }

  function imageToBase64(dataUrl) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        var maxSide = 2000;
        var w = img.width, h = img.height;
        if (w > maxSide || h > maxSide) {
          var ratio = Math.min(maxSide / w, maxSide / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var ctx = c.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        var out = c.toDataURL('image/jpeg', 0.88);
        var parts = out.split(',');
        resolve({ base64: parts[1], mimeType: 'image/jpeg' });
      };
      img.onerror = function () { reject(new Error('图片解码失败')); };
      img.src = dataUrl;
    });
  }

  function buildGradingPrompt(refAnswer, maxScore) {
    return '你是一位资深地理阅卷老师，正在批改学生答题卡。请严格、公正地逐题评分。\n\n' +
      '【参考答案及评分标准】\n' + refAnswer + '\n\n' +
      '【整卷总分】' + maxScore + '分（正反面所有页面合计满分）\n\n' +
      '═══════════════════════════════════════\n' +
      '📌 评分规则（必须严格遵守）：\n' +
      '═══════════════════════════════════════\n\n' +
      '1️⃣ 逐题打分（最重要）：\n' +
      '   - 必须逐一识别本页包含的每道题目\n' +
      '   - 对每道题单独给分，最后汇总为本页总分\n' +
      '   - 绝不允许凭感觉给一个大概分数\n\n' +
      '2️⃣ 选择题评分：\n' +
      '   - 仔细看学生填涂的 A/B/C/D 选项\n' +
      '   - 与参考答案完全一致 → 满分\n' +
      '   - 未填涂/填涂不清/多选/错选 → 0 分\n\n' +
      '3️⃣ 主观题评分（按要点给分）：\n' +
      '   - 对照参考答案的每个得分点\n' +
      '   - 答对 1 个要点 → 给对应分数\n' +
      '   - 部分正确 → 给部分分数\n' +
      '   - 完全错误/未作答 → 0 分\n' +
      '   - 表述不规范但意思对 → 不扣分\n\n' +
      '4️⃣ 本页满分计算：\n' +
      '   - 整卷 ' + maxScore + ' 分，本页只占其中一部分\n' +
      '   - 根据本页实际包含的题目及其分值，计算本页 maxScore\n' +
      '   - 如果无法确定本页具体包含哪些题，按 整卷÷页数 估算\n\n' +
      '5️⃣ 识别学生信息：\n' +
      '   - 在答题卡顶部或左上角寻找学生姓名/学号\n\n' +
      '═══════════════════════════════════════\n' +
      '📤 输出格式（仅输出 JSON，不要其他内容）：\n' +
      '═══════════════════════════════════════\n\n' +
      '{\n' +
      '  "studentName": "姓名或学号（识别不到则留空字符串）",\n' +
      '  "score": 本页实际得分（数字，逐题求和）,\n' +
      '  "maxScore": 本页实际满分（数字）,\n' +
      '  "summary": "简评（15字以内）",\n' +
      '  "details": "详细评语：列出每道题的得分情况",\n' +
      '  "itemBreakdown": [\n' +
      '    {"q": "第1题", "full": 2, "got": 2, "note": "A 正确"}\n' +
      '  ]\n' +
      '}\n\n' +
      '⚠️ 注意：score 必须等于所有 itemBreakdown 中 got 之和；maxScore 必须等于所有 full 之和。';
  }

  /*
   * 从模型输出中稳健地提取 JSON 对象。
   * 模型常把 JSON 包在 ```json 代码围栏里，也可能因 max_tokens 截断而缺少结尾，
   * 因此这里做括号配平扫描 + 截断修复，而不是简单正则截取。
   */
  function extractJsonObject(text) {
    var s = String(text || '').replace(/```(?:json)?/gi, '').replace(/```/g, '');
    var start = s.indexOf('{');
    if (start < 0) return null;
    var depth = 0, inStr = false, esc = false, end = -1;
    for (var i = start; i < s.length; i++) {
      var c = s[i];
      if (inStr) {
        if (esc) esc = false;
        else if (c === '\\') esc = true;
        else if (c === '"') inStr = false;
        continue;
      }
      if (c === '"') { inStr = true; continue; }
      if (c === '{') depth++;
      else if (c === '}') { depth--; if (depth === 0) { end = i; break; } }
    }
    if (end > 0) return s.slice(start, end + 1);

    // 截断修复：补齐未闭合的字符串与括号
    var t = s.slice(start);
    if (inStr) t += '"';
    t = t.replace(/,\s*$/, '');
    // 统计仍未闭合的 { 与 [
    var stack = [];
    inStr = false; esc = false;
    for (var k = 0; k < t.length; k++) {
      var ch = t[k];
      if (inStr) {
        if (esc) esc = false;
        else if (ch === '\\') esc = true;
        else if (ch === '"') inStr = false;
        continue;
      }
      if (ch === '"') { inStr = true; continue; }
      if (ch === '{') stack.push('}');
      else if (ch === '[') stack.push(']');
      else if (ch === '}' || ch === ']') stack.pop();
    }
    // 去掉末尾残缺的 "key": 或 "key"
    t = t.replace(/,?\s*"[^"]*"\s*:?\s*$/, '');
    t = t.replace(/,\s*$/, '');
    while (stack.length) t += stack.pop();
    return t;
  }

  function parseGradingJson(text, fallbackMax) {
    var raw = extractJsonObject(text);
    if (raw) {
      try {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          o.score = Number(o.score) || 0;
          o.maxScore = Number(o.maxScore) || fallbackMax;
          o.summary = o.summary || '';
          o.details = o.details || '';
          if (!Array.isArray(o.itemBreakdown)) o.itemBreakdown = [];
          return o;
        }
      } catch (e) { /* 落到下面的兜底 */ }
    }
    var m = String(text || '').match(/score["\s:]+(\d+)/i) ||
            String(text || '').match(/分数["\s:：]+(\d+)/) ||
            String(text || '').match(/(\d+)\s*[\/分]/);
    var plain = String(text || '').replace(/```(?:json)?/gi, '').replace(/```/g, '').trim();
    return {
      score: m ? parseInt(m[1], 10) : 0,
      maxScore: fallbackMax,
      summary: '需人工复核',
      details: plain.slice(0, 400),
      itemBreakdown: []
    };
  }

  function startGrading() {
    var refAnswer = (document.getElementById('gradingRefAnswer').value || '').trim();
    var maxScore = parseInt(document.getElementById('gradingMaxScore').value, 10) || 10;
    var channelId = document.getElementById('gradingProvider').value;
    var ch = AI_CHANNELS[channelId] || AI_CHANNELS[DEFAULT_CHANNEL];

    if (!gradingImages.length) { showToast('请先添加学生答案截图'); return; }
    if (!refAnswer) { showToast('请输入参考答案和评分标准'); return; }
    if (!ch.vision) {
      showToast('「' + ch.name + '」不支持图片识别，请切换为智谱 AI 或其他视觉通道'); return;
    }
    if (channelNeedsKey(ch) && !(document.getElementById('gradingApiKey').value || lsGet('geo_ai_key_' + channelId) || '').trim()) {
      showToast('当前通道需要 API 密钥，或切换为「智谱 AI（内置密钥）」'); return;
    }

    var total = gradingImages.length;
    var startBtn = document.getElementById('btnStartGrading');
    startBtn.disabled = true;
    updateGradingStatus('working', 'AI 正在阅卷中（共 ' + total + ' 份）...');
    document.getElementById('gradingProgressWrap').style.display = 'block';
    document.getElementById('gradingProgressFill').style.width = '0%';
    document.getElementById('gradingResultArea').innerHTML =
      '<div style="text-align:center;padding:20px;color:var(--text-muted)">⏳ 正在逐份批改中...</div>';
    document.getElementById('gradingResultCount').textContent = '';

    gradingAbortController = new AbortController();
    var results = [];
    var idx = 0;

    function next() {
      if (idx >= total || gradingAbortController.signal.aborted) return finish();
      var item = gradingImages[idx];

      document.getElementById('gradingProgressText').textContent =
        '正在批改第 ' + (idx + 1) + '/' + total + ' 份：' + item.name;
      document.getElementById('gradingProgressFill').style.width = (idx / total * 100) + '%';
      document.getElementById('gradingResultArea').innerHTML =
        '<div style="text-align:center;padding:16px;color:var(--text-muted)">⏳ 正在处理第 <strong>' + (idx + 1) + '</strong>/' + total + ' 份：<br>' +
        '<span style="font-size:0.85rem">' + esc(item.name) + '</span></div>';

      if (item.error || !item.dataUrl) {
        results.push({ name: item.name, score: 0, success: false, error: item.error || '文件读取失败' });
        idx++;
        return next();
      }

      imageToBase64(item.dataUrl).then(function (r) {
        var prompt = buildGradingPrompt(refAnswer, maxScore);
        var messages = [{
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: 'data:' + r.mimeType + ';base64,' + r.base64 } },
            { type: 'text', text: prompt }
          ]
        }];
        // 视觉模型 glm-4v-flash 的 max_tokens 上限为 1024，超出会被服务端拒绝
        return callAI(channelId, ch.visionModel, messages, { temperature: 0.3, max_tokens: 1024 });
      }).then(function (content) {
        var parsed = parseGradingJson(content, maxScore);
        results.push({
          name: item.name,
          studentName: parsed.studentName || '',
          score: parsed.score || 0,
          maxScore: parsed.maxScore || maxScore,
          summary: parsed.summary || '',
          details: parsed.details || '',
          itemBreakdown: parsed.itemBreakdown || [],
          success: true
        });
      }).catch(function (err) {
        if (gradingAbortController && gradingAbortController.signal.aborted) {
          results.push({ name: item.name, score: 0, success: false, error: '已跳过（用户停止）' });
        } else {
          results.push({ name: item.name, score: 0, success: false, error: err.message });
        }
      }).then(function () {
        idx++;
        next();
      });
    }

    function finish() {
      lastGradingResults = results;
      lastGradingMaxScore = maxScore;
      renderGradingResults(results, total, maxScore);

      var okCount = results.filter(function (r) { return r.success; }).length;
      var names = {};
      results.forEach(function (r) {
        if (!r.success) return;
        var n = (r.studentName || '').trim() || r.name.replace(/\.[^.]+$/, '');
        names[n] = true;
      });
      var stuCount = Object.keys(names).length || okCount;

      var aborted = gradingAbortController && gradingAbortController.signal.aborted;
      document.getElementById('gradingProgressFill').style.width = '100%';
      document.getElementById('gradingProgressText').textContent = aborted ? '阅卷已停止' : '✅ 全部批改完成';
      updateGradingStatus(aborted ? 'idle' : 'done',
        (aborted ? '阅卷已停止 · 已完成 ' : '阅卷完成 · 共 ') + total + ' 张，成功 ' + okCount + ' 张，' + stuCount + ' 名学生');
      document.getElementById('gradingResultCount').textContent = '（共 ' + total + ' 张 · ' + stuCount + ' 人）';
      document.getElementById('btnExportScores').style.display = okCount ? '' : 'none';
      startBtn.disabled = false;
      gradingAbortController = null;
    }

    next();
  }

  function stopGrading() {
    if (gradingAbortController) gradingAbortController.abort();
  }

  function onGroupModeChange() {
    if (!lastGradingResults || !lastGradingResults.length) return;
    renderGradingResults(lastGradingResults, lastGradingResults.length, lastGradingMaxScore);
  }

  function groupResults(results, mode) {
    var ok = results.filter(function (r) { return r.success; });
    var failed = results.filter(function (r) { return !r.success; });

    if (mode === 'none') {
      return ok.map(function (r) {
        return { key: r.name, label: r.name, items: [r], score: r.score, maxScore: r.maxScore, studentName: r.studentName };
      }).concat(failed.map(function (r) {
        return { key: r.name, label: r.name, items: [r], score: 0, maxScore: 0, studentName: '', failed: true };
      }));
    }

    var groups = [];
    if (mode === 'pair2') {
      for (var i = 0; i < ok.length; i += 2) {
        var pair = ok.slice(i, i + 2);
        groups.push({
          key: 'p' + i,
          label: (pair[0].studentName || pair[0].name.replace(/\.[^.]+$/, '')) + (pair.length > 1 ? ' 等' + pair.length + ' 页' : ''),
          items: pair,
          score: pair.reduce(function (s, x) { return s + x.score; }, 0),
          maxScore: pair.reduce(function (s, x) { return s + x.maxScore; }, 0),
          studentName: pair[0].studentName
        });
      }
    } else if (mode === 'aiName') {
      var map = {};
      ok.forEach(function (r) {
        var k = (r.studentName || '').trim() || ('未识别-' + r.name);
        if (!map[k]) map[k] = [];
        map[k].push(r);
      });
      Object.keys(map).forEach(function (k) {
        var items = map[k];
        groups.push({
          key: k,
          label: k,
          items: items,
          score: items.reduce(function (s, x) { return s + x.score; }, 0),
          maxScore: items.reduce(function (s, x) { return s + x.maxScore; }, 0),
          studentName: k
        });
      });
    } else {
      var map2 = {};
      ok.forEach(function (r) {
        var k = r.name.replace(/[-_]?\d*\.[^.]+$/, '') || r.name;
        if (!map2[k]) map2[k] = [];
        map2[k].push(r);
      });
      Object.keys(map2).forEach(function (k) {
        var items = map2[k];
        groups.push({
          key: k,
          label: k,
          items: items,
          score: items.reduce(function (s, x) { return s + x.score; }, 0),
          maxScore: items.reduce(function (s, x) { return s + x.maxScore; }, 0),
          studentName: items[0].studentName
        });
      });
    }

    failed.forEach(function (r) {
      groups.push({ key: 'f-' + r.name, label: r.name, items: [r], score: 0, maxScore: 0, studentName: '', failed: true });
    });
    return groups;
  }

  function renderGradingResults(results, total, maxScore) {
    var area = document.getElementById('gradingResultArea');
    if (!area) return;
    var mode = (document.getElementById('groupMode') || {}).value || 'pair2';
    var groups = groupResults(results, mode);
    var okGroups = groups.filter(function (g) { return !g.failed; });

    if (!groups.length) {
      area.innerHTML = '<div class="grading-result-empty">暂无结果</div>';
      return;
    }

    var avg = 0;
    if (okGroups.length) {
      avg = okGroups.reduce(function (s, g) {
        return s + (g.maxScore ? g.score / g.maxScore * 100 : 0);
      }, 0) / okGroups.length;
    }

    var html = '<div class="grading-summary-bar">' +
      '<div><span class="score-big">' + avg.toFixed(1) + '</span> <span style="font-size:0.8rem">平均得分率 %</span></div>' +
      '<div style="font-size:0.8rem;color:var(--text-muted)">共 ' + groups.length + ' 组 · 满分基准 ' + maxScore + ' 分</div>' +
      '</div>';

    groups.forEach(function (g) {
      if (g.failed) {
        html += '<div class="grading-result-item">' +
          '<div class="result-header"><strong>' + esc(g.label) + '</strong><span style="color:#dc2626;font-size:0.8rem">失败</span></div>' +
          '<div style="font-size:0.8rem;color:#dc2626">' + esc(g.items[0].error || '未知错误') + '</div>' +
          '</div>';
        return;
      }
      var rate = g.maxScore ? (g.score / g.maxScore * 100) : 0;
      var details = g.items.map(function (it) {
        return '<div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px">' +
          '<strong>' + esc(it.name) + '</strong>：' + esc(it.summary || '') +
          (it.details ? '<br>' + esc(it.details) : '') +
          '</div>';
      }).join('');
      html += '<div class="grading-result-item">' +
        '<div class="result-header">' +
          '<strong>' + esc(g.label) + '</strong>' +
          '<span class="result-score">' + g.score + ' / ' + g.maxScore + ' 分（' + rate.toFixed(1) + '%）</span>' +
        '</div>' + details +
        '</div>';
    });

    area.innerHTML = html;
  }

  function exportGradingScores() {
    if (!lastGradingResults || !lastGradingResults.length) { showToast('暂无成绩可导出'); return; }
    var mode = (document.getElementById('groupMode') || {}).value || 'pair2';
    var groups = groupResults(lastGradingResults, mode);
    var rows = [['分组/学生', '得分', '满分', '得分率(%)', '简评', '明细']];
    groups.forEach(function (g) {
      if (g.failed) {
        rows.push([g.label, '', '', '', '失败', g.items[0].error || '']);
        return;
      }
      var rate = g.maxScore ? (g.score / g.maxScore * 100).toFixed(1) : '';
      rows.push([
        g.label,
        g.score,
        g.maxScore,
        rate,
        g.items.map(function (x) { return x.summary || ''; }).join(' | '),
        g.items.map(function (x) { return x.details || ''; }).join(' | ')
      ]);
    });

    var csv = '\uFEFF' + rows.map(function (r) {
      return r.map(function (c) {
        var s = String(c == null ? '' : c).replace(/"/g, '""');
        return '"' + s + '"';
      }).join(',');
    }).join('\r\n');

    var blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'AI阅卷成绩_' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    showToast('成绩已导出');
  }

  /* ---------- 初始化 ---------- */

  function init() {
    // 首页热门平台
    renderPlatforms(document.getElementById('hotPlatforms'), platforms.slice(0, 4));

    // 平台资源页
    renderPlatformFilterBar();
    renderPlatforms(document.getElementById('allPlatforms'), platforms);

    // 分类浏览
    renderCategories();

    // 上传
    initUpload();

    // 精选资源
    renderGradeResources('qishang');

    // AI 通道
    var savedChannel = lsGet('geo_ai_channel');
    var aiSel = document.getElementById('aiProvider');
    if (savedChannel && AI_CHANNELS[savedChannel]) aiSel.value = savedChannel;
    else aiSel.value = DEFAULT_CHANNEL;
    switchAIProvider();

    var savedGrading = lsGet('geo_grading_channel');
    var gSel = document.getElementById('gradingProvider');
    if (savedGrading && AI_CHANNELS[savedGrading] && AI_CHANNELS[savedGrading].vision) gSel.value = savedGrading;
    else gSel.value = DEFAULT_CHANNEL;
    switchGradingProvider();

    // 密钥输入联动
    var keyInput = document.getElementById('aiApiKey');
    if (keyInput) keyInput.addEventListener('input', updateAIStatus);

    // 模态框关闭
    var modal = document.getElementById('resModal');
    if (modal) {
      modal.addEventListener('click', function (e) {
        if (e.target === modal) closeResModal();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeResModal();
    });

    // AI 输入框自适应高度
    var aiInput = document.getElementById('aiInput');
    if (aiInput) {
      aiInput.addEventListener('input', function () {
        aiInput.style.height = 'auto';
        aiInput.style.height = Math.min(aiInput.scrollHeight, 160) + 'px';
      });
    }

    renderGradingThumbs();
  }

  // 暴露到全局（供 HTML 内联事件调用）
  window.showPage = showPage;
  window.heroSearch = heroSearch;
  window.quickSearch = quickSearch;
  window.selectEngine = selectEngine;
  window.doSearch = doSearch;
  window.filterPlatformGroup = filterPlatformGroup;
  window.filterCategory = filterCategory;
  window.openResource = openResource;
  window.closeResModal = closeResModal;
  window.showGrade = showGrade;
  window.toggleChapter = toggleChapter;
  window.downloadFile = downloadFile;
  window.removeFile = removeFile;
  window.exportAllFiles = exportAllFiles;
  window.switchAIProvider = switchAIProvider;
  window.saveAISettings = saveAISettings;
  window.setAIMode = setAIMode;
  window.sendAIMessage = sendAIMessage;
  window.clearAIChat = clearAIChat;
  window.switchGradingProvider = switchGradingProvider;
  window.saveGradingApiKey = saveGradingApiKey;
  window.triggerGradingUpload = triggerGradingUpload;
  window.handleGradingImage = handleGradingImage;
  window.handleGradingDrop = handleGradingDrop;
  window.removeGradingImage = removeGradingImage;
  window.clearGradingImages = clearGradingImages;
  window.startGrading = startGrading;
  window.stopGrading = stopGrading;
  window.onGroupModeChange = onGroupModeChange;
  window.exportGradingScores = exportGradingScores;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
