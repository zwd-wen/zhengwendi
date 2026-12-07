/**
 * 姓名：郑雯迪 | 学号：24001010525 |
 * 时间：2026-11-26 | 大模型：DeepSeek-V4.1-Flash
 *
 * 说明：AI 新闻列表页逻辑。前台通过本地化的 supabase-js 直连 Supabase，
 *      读取 zheng_ai_news 表，实现搜索、分类筛选、排序、分页与详情查看。
 */
(function () {
  'use strict';

  /* Supabase 项目配置：publishable key 可安全用于浏览器端（仅开放只读策略） */
  var ZHENG_SUPABASE_URL = 'https://dqsppxwetmqbwqsskiyl.supabase.co';
  var ZHENG_SUPABASE_KEY = 'sb_publishable_Iw4pZ9Q6T_edSyIjVB8tiw_Tkr__9cD';
  var ZHENG_TABLE = 'zheng_ai_news';
  var ZHENG_PAGE_SIZE = 6;

  var zhengClient = window.supabase.createClient(ZHENG_SUPABASE_URL, ZHENG_SUPABASE_KEY);

  var zhengState = {
    page: 1,
    keyword: '',
    category: '',
    sort: 'latest',
    total: 0,
    list: [],
    loading: false
  };

  var zhengEl = function (zhengId) {
    return document.getElementById(zhengId);
  };

  /* ========== 工具 ========== */

  function zhengEscape(zhengValue) {
    return String(zhengValue == null ? '' : zhengValue)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function zhengFormatNumber(zhengValue) {
    return String(Number(zhengValue) || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function zhengFormatDate(zhengValue, zhengWithTime) {
    if (!zhengValue) return '—';
    var zhengDate = new Date(zhengValue);
    if (isNaN(zhengDate.getTime())) return '—';
    var zhengPad = function (zhengNum) {
      return String(zhengNum).padStart(2, '0');
    };
    var zhengDay = zhengDate.getFullYear() + '-' + zhengPad(zhengDate.getMonth() + 1) + '-' + zhengPad(zhengDate.getDate());
    if (!zhengWithTime) return zhengDay;
    return zhengDay + ' ' + zhengPad(zhengDate.getHours()) + ':' + zhengPad(zhengDate.getMinutes());
  }

  /* 提示 */
  function zhengToast(zhengMessage, zhengType) {
    var zhengLayer = zhengEl('zheng-ai-toast-layer');
    var zhengItem = document.createElement('div');
    zhengItem.className = 'zheng-ai-toast zheng-ai-toast--' + (zhengType || 'error');
    zhengItem.textContent = zhengMessage;
    zhengLayer.appendChild(zhengItem);
    window.setTimeout(function () {
      zhengItem.style.opacity = '0';
      zhengItem.style.transform = 'translateY(-10px)';
      zhengItem.style.transition = 'all 0.25s ease';
      window.setTimeout(function () {
        if (zhengItem.parentNode) zhengItem.parentNode.removeChild(zhengItem);
      }, 260);
    }, 3200);
  }

  /* 关键字中的过滤语法字符需要清理，避免 PostgREST 解析异常 */
  function zhengSafeKeyword(zhengValue) {
    return String(zhengValue || '').replace(/[%(),.*"\\]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /* ========== 数据加载 ========== */

  function zhengLoadOverview() {
    zhengClient
      .from(ZHENG_TABLE)
      .select('zheng_id', { count: 'exact', head: true })
      .then(function (zhengResult) {
        if (zhengResult.error) {
          console.error('[zheng][AI新闻] 统计总数失败：', zhengResult.error);
          return;
        }
        zhengEl('zheng-ai-stat-total').textContent = zhengResult.count || 0;
      });

    zhengClient
      .from(ZHENG_TABLE)
      .select('zheng_category')
      .then(function (zhengResult) {
        if (zhengResult.error) {
          console.error('[zheng][AI新闻] 读取分类失败：', zhengResult.error);
          return;
        }
        var zhengCategories = Array.from(new Set((zhengResult.data || []).map(function (zhengRow) {
          return zhengRow.zheng_category;
        }))).filter(Boolean).sort(function (zhengA, zhengB) {
          return zhengA.localeCompare(zhengB, 'zh-Hans-CN');
        });
        zhengEl('zheng-ai-stat-category').textContent = zhengCategories.length;
        zhengEl('zheng-ai-category').innerHTML = '<option value="">全部分类</option>'
          + zhengCategories.map(function (zhengName) {
            return '<option value="' + zhengEscape(zhengName) + '"'
              + (zhengState.category === zhengName ? ' selected' : '') + '>'
              + zhengEscape(zhengName) + '</option>';
          }).join('');
      });

    zhengClient
      .from(ZHENG_TABLE)
      .select('zheng_published_at')
      .order('zheng_published_at', { ascending: false })
      .limit(1)
      .then(function (zhengResult) {
        if (zhengResult.error) {
          console.error('[zheng][AI新闻] 读取最新时间失败：', zhengResult.error);
          return;
        }
        var zhengLatest = zhengResult.data && zhengResult.data[0];
        zhengEl('zheng-ai-stat-latest').textContent = zhengLatest
          ? zhengFormatDate(zhengLatest.zheng_published_at) : '—';
      });
  }

  function zhengRenderSkeleton() {
    var zhengGrid = zhengEl('zheng-ai-grid');
    zhengGrid.innerHTML = new Array(ZHENG_PAGE_SIZE).fill('<div class="zheng-ai-skeleton"></div>').join('');
    zhengEl('zheng-ai-empty').hidden = true;
  }

  function zhengLoadList() {
    if (zhengState.loading) return;
    zhengState.loading = true;
    zhengRenderSkeleton();

    var zhengFrom = (zhengState.page - 1) * ZHENG_PAGE_SIZE;
    var zhengTo = zhengFrom + ZHENG_PAGE_SIZE - 1;
    var zhengQuery = zhengClient
      .from(ZHENG_TABLE)
      .select('*', { count: 'exact' });

    if (zhengState.keyword) {
      var zhengKeyword = zhengSafeKeyword(zhengState.keyword);
      if (zhengKeyword) {
        zhengQuery = zhengQuery.or(
          'zheng_title.ilike.%' + zhengKeyword + '%,'
          + 'zheng_summary.ilike.%' + zhengKeyword + '%,'
          + 'zheng_author.ilike.%' + zhengKeyword + '%'
        );
      }
    }

    if (zhengState.category) {
      zhengQuery = zhengQuery.eq('zheng_category', zhengState.category);
    }

    var zhengSortField = zhengState.sort === 'hot' ? 'zheng_views' : 'zheng_published_at';
    zhengQuery = zhengQuery
      .order(zhengSortField, { ascending: false })
      .order('zheng_id', { ascending: false })
      .range(zhengFrom, zhengTo);

    zhengQuery.then(function (zhengResult) {
      zhengState.loading = false;
      if (zhengResult.error) {
        console.error('[zheng][AI新闻] 读取列表失败：', zhengResult.error);
        zhengEl('zheng-ai-grid').innerHTML = '';
        zhengEl('zheng-ai-pager').innerHTML = '';
        zhengEl('zheng-ai-empty').hidden = false;
        zhengEl('zheng-ai-empty-title').textContent = '新闻加载失败';
        zhengEl('zheng-ai-empty-desc').textContent = '请检查网络连接后重试：' + zhengResult.error.message;
        zhengEl('zheng-ai-total').textContent = '0';
        zhengToast('Supabase 数据读取失败：' + zhengResult.error.message);
        return;
      }

      zhengState.list = zhengResult.data || [];
      zhengState.total = zhengResult.count || 0;

      var zhengTotalPages = Math.max(1, Math.ceil(zhengState.total / ZHENG_PAGE_SIZE));
      if (zhengState.page > zhengTotalPages) {
        zhengState.page = zhengTotalPages;
        zhengLoadList();
        return;
      }

      zhengEl('zheng-ai-total').textContent = zhengState.total;
      zhengRenderCards();
    }).catch(function (zhengError) {
      zhengState.loading = false;
      console.error('[zheng][AI新闻] 请求异常：', zhengError);
      zhengEl('zheng-ai-grid').innerHTML = '';
      zhengEl('zheng-ai-empty').hidden = false;
      zhengEl('zheng-ai-empty-title').textContent = '无法连接 Supabase';
      zhengEl('zheng-ai-empty-desc').textContent = '请确认 supabase-js 已本地加载，且网络可访问项目地址。';
      zhengToast('网络请求异常，请稍后重试');
    });
  }

  /* ========== 渲染 ========== */

  function zhengRenderCards() {
    var zhengGrid = zhengEl('zheng-ai-grid');
    var zhengEmpty = zhengEl('zheng-ai-empty');
    var zhengPager = zhengEl('zheng-ai-pager');

    if (!zhengState.list.length) {
      zhengGrid.innerHTML = '';
      zhengEmpty.hidden = false;
      zhengEl('zheng-ai-empty-title').textContent = '暂无匹配的新闻';
      zhengEl('zheng-ai-empty-desc').textContent = '试试更换关键字、切换分类或重置筛选条件。';
      zhengPager.innerHTML = '';
      return;
    }

    zhengEmpty.hidden = true;
    zhengGrid.innerHTML = zhengState.list.map(function (zhengItem) {
      var zhengTags = (zhengItem.zheng_tags || []).slice(0, 3).map(function (zhengTag) {
        return '<span class="zheng-ai-card__tag">' + zhengEscape(zhengTag) + '</span>';
      }).join('');

      return '<article class="zheng-ai-card">'
        + '<div class="zheng-ai-card__cover">'
        + '<img src="' + zhengEscape(zhengItem.zheng_cover) + '" alt="' + zhengEscape(zhengItem.zheng_title) + '" loading="lazy" onerror="this.style.display=\'none\'" />'
        + '<span class="zheng-ai-card__badge">' + zhengEscape(zhengItem.zheng_category) + '</span>'
        + '</div>'
        + '<div class="zheng-ai-card__body">'
        + '<h2 class="zheng-ai-card__title">' + zhengEscape(zhengItem.zheng_title) + '</h2>'
        + '<p class="zheng-ai-card__summary">' + zhengEscape(zhengItem.zheng_summary) + '</p>'
        + '<div class="zheng-ai-card__tags">' + zhengTags + '</div>'
        + '<div class="zheng-ai-card__foot">'
        + '<div class="zheng-ai-card__meta">'
        + '<span>' + zhengEscape(zhengItem.zheng_source) + ' · ' + zhengEscape(zhengItem.zheng_author) + '</span>'
        + '<span>' + zhengFormatDate(zhengItem.zheng_published_at, true) + ' · ' + zhengFormatNumber(zhengItem.zheng_views) + ' 次浏览</span>'
        + '</div>'
        + '<button type="button" class="zheng-ai-card__more" data-zheng-id="' + zhengItem.zheng_id + '">阅读全文</button>'
        + '</div>'
        + '</div>'
        + '</article>';
    }).join('');

    zhengRenderPager();
  }

  function zhengRenderPager() {
    var zhengPager = zhengEl('zheng-ai-pager');
    var zhengTotalPages = Math.max(1, Math.ceil(zhengState.total / ZHENG_PAGE_SIZE));
    if (zhengTotalPages <= 1) {
      zhengPager.innerHTML = '';
      return;
    }

    var zhengHtml = '<button type="button" class="zheng-ai-pager__btn" data-zheng-page="'
      + (zhengState.page - 1) + '"' + (zhengState.page <= 1 ? ' disabled' : '') + '>上一页</button>';

    var zhengStart = Math.max(1, zhengState.page - 2);
    var zhengEnd = Math.min(zhengTotalPages, zhengStart + 4);
    zhengStart = Math.max(1, zhengEnd - 4);

    if (zhengStart > 1) {
      zhengHtml += '<button type="button" class="zheng-ai-pager__btn" data-zheng-page="1">1</button>'
        + (zhengStart > 2 ? '<span class="zheng-ai-pager__dots">…</span>' : '');
    }

    for (var zhengPageNo = zhengStart; zhengPageNo <= zhengEnd; zhengPageNo += 1) {
      zhengHtml += '<button type="button" class="zheng-ai-pager__btn'
        + (zhengPageNo === zhengState.page ? ' is-active' : '')
        + '" data-zheng-page="' + zhengPageNo + '">' + zhengPageNo + '</button>';
    }

    if (zhengEnd < zhengTotalPages) {
      zhengHtml += (zhengEnd < zhengTotalPages - 1 ? '<span class="zheng-ai-pager__dots">…</span>' : '')
        + '<button type="button" class="zheng-ai-pager__btn" data-zheng-page="' + zhengTotalPages + '">'
        + zhengTotalPages + '</button>';
    }

    zhengHtml += '<button type="button" class="zheng-ai-pager__btn" data-zheng-page="'
      + (zhengState.page + 1) + '"' + (zhengState.page >= zhengTotalPages ? ' disabled' : '') + '>下一页</button>';

    zhengPager.innerHTML = zhengHtml;
  }

  /* ========== 详情 ========== */

  function zhengOpenDetail(zhengId) {
    var zhengItem = zhengState.list.filter(function (zhengRow) {
      return String(zhengRow.zheng_id) === String(zhengId);
    })[0];
    if (!zhengItem) return;

    zhengEl('zheng-ai-modal-cover').src = zhengItem.zheng_cover || '';
    zhengEl('zheng-ai-modal-cover').alt = zhengItem.zheng_title;
    zhengEl('zheng-ai-modal-category').textContent = zhengItem.zheng_category;
    zhengEl('zheng-ai-modal-title').textContent = zhengItem.zheng_title;
    zhengEl('zheng-ai-modal-source').textContent = '来源：' + zhengItem.zheng_source;
    zhengEl('zheng-ai-modal-author').textContent = '作者：' + zhengItem.zheng_author;
    zhengEl('zheng-ai-modal-date').textContent = '发布：' + zhengFormatDate(zhengItem.zheng_published_at, true);
    zhengEl('zheng-ai-modal-views').textContent = '浏览：' + zhengFormatNumber(zhengItem.zheng_views);

    zhengEl('zheng-ai-modal-content').innerHTML = String(zhengItem.zheng_content || '').split(/\n+/)
      .filter(Boolean)
      .map(function (zhengParagraph) {
        return '<p>' + zhengEscape(zhengParagraph) + '</p>';
      }).join('');

    zhengEl('zheng-ai-modal-tags').innerHTML = (zhengItem.zheng_tags || []).map(function (zhengTag) {
      return '<span class="zheng-ai-card__tag">' + zhengEscape(zhengTag) + '</span>';
    }).join('');

    zhengEl('zheng-ai-modal').classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function zhengCloseDetail() {
    zhengEl('zheng-ai-modal').classList.remove('is-open');
    document.body.style.overflow = '';
  }

  /* ========== 事件绑定 ========== */

  var zhengSearchTimer = null;
  zhengEl('zheng-ai-keyword').addEventListener('input', function (zhengEvent) {
    var zhengValue = zhengEvent.target.value.trim();
    window.clearTimeout(zhengSearchTimer);
    zhengSearchTimer = window.setTimeout(function () {
      zhengState.keyword = zhengValue;
      zhengState.page = 1;
      zhengLoadList();
    }, 350);
  });

  zhengEl('zheng-ai-category').addEventListener('change', function (zhengEvent) {
    zhengState.category = zhengEvent.target.value;
    zhengState.page = 1;
    zhengLoadList();
  });

  zhengEl('zheng-ai-sort').addEventListener('change', function (zhengEvent) {
    zhengState.sort = zhengEvent.target.value;
    zhengState.page = 1;
    zhengLoadList();
  });

  zhengEl('zheng-ai-reset').addEventListener('click', function () {
    zhengEl('zheng-ai-keyword').value = '';
    zhengEl('zheng-ai-category').value = '';
    zhengEl('zheng-ai-sort').value = 'latest';
    zhengState.keyword = '';
    zhengState.category = '';
    zhengState.sort = 'latest';
    zhengState.page = 1;
    zhengLoadList();
  });

  zhengEl('zheng-ai-retry').addEventListener('click', function () {
    zhengLoadList();
    zhengLoadOverview();
  });

  zhengEl('zheng-ai-grid').addEventListener('click', function (zhengEvent) {
    var zhengButton = zhengEvent.target.closest('[data-zheng-id]');
    if (!zhengButton) return;
    zhengOpenDetail(zhengButton.getAttribute('data-zheng-id'));
  });

  zhengEl('zheng-ai-pager').addEventListener('click', function (zhengEvent) {
    var zhengButton = zhengEvent.target.closest('[data-zheng-page]');
    if (!zhengButton || zhengButton.disabled) return;
    var zhengPage = parseInt(zhengButton.getAttribute('data-zheng-page'), 10);
    if (!Number.isFinite(zhengPage) || zhengPage < 1) return;
    zhengState.page = zhengPage;
    zhengLoadList();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  zhengEl('zheng-ai-modal-close').addEventListener('click', zhengCloseDetail);
  zhengEl('zheng-ai-modal').addEventListener('click', function (zhengEvent) {
    if (zhengEvent.target === zhengEl('zheng-ai-modal')) zhengCloseDetail();
  });
  document.addEventListener('keydown', function (zhengEvent) {
    if (zhengEvent.key === 'Escape') zhengCloseDetail();
  });

  /* ========== 初始化 ========== */

  zhengLoadOverview();
  zhengLoadList();
  console.log('[zheng][AI新闻] 页面初始化完成，数据源：Supabase / ' + ZHENG_TABLE);
})();
