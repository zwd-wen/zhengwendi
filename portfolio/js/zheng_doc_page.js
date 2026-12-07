/**
 * 姓名：郑雯迪 | 学号：24001010525 |
 * 时间：2026-11-26 | 大模型：DeepSeek-V4.1-Flash
 *
 * 说明：根据 data-zheng-doc 渲染后台接口页面说明文档。
 */
(function () {
  'use strict';

  var zhengRoot = document.getElementById('zheng-doc-root');
  if (!zhengRoot) return;

  var zhengSlug = zhengRoot.getAttribute('data-zheng-doc');
  var zhengPages = window.ZHENG_DOC_PAGES || [];
  var zhengCurrentIndex = -1;

  for (var zhengIndex = 0; zhengIndex < zhengPages.length; zhengIndex += 1) {
    if (zhengPages[zhengIndex].slug === zhengSlug) {
      zhengCurrentIndex = zhengIndex;
      break;
    }
  }

  function zhengEl(zhengTag, zhengClass, zhengText) {
    var zhengNode = document.createElement(zhengTag);
    if (zhengClass) zhengNode.className = zhengClass;
    if (zhengText !== undefined) zhengNode.textContent = zhengText;
    return zhengNode;
  }

  function zhengBuildHeader() {
    var zhengHeader = zhengEl('header', 'zheng-doc-nav');
    var zhengBrand = zhengEl('a', 'zheng-doc-nav__brand');
    zhengBrand.href = 'home.html';
    zhengBrand.appendChild(zhengEl('span', 'zheng-doc-nav__seal', '茶'));
    zhengBrand.appendChild(zhengEl('span', '', '茶韵千年 / 功能文档'));

    var zhengLinks = zhengEl('div', 'zheng-doc-nav__links');
    var zhengHome = zhengEl('a', '', '作品集首页');
    zhengHome.href = 'home.html';
    var zhengDocs = zhengEl('a', '', '全部文档');
    zhengDocs.href = 'home.html#docs';
    var zhengResume = zhengEl('a', '', '个人简历');
    zhengResume.href = 'resume.html';
    var zhengBack = zhengEl('a', 'is-primary', '返回作品集');
    zhengBack.href = 'home.html';
    zhengLinks.appendChild(zhengHome);
    zhengLinks.appendChild(zhengDocs);
    zhengLinks.appendChild(zhengResume);
    zhengLinks.appendChild(zhengBack);

    zhengHeader.appendChild(zhengBrand);
    zhengHeader.appendChild(zhengLinks);
    zhengRoot.parentNode.insertBefore(zhengHeader, zhengRoot);
  }

  function zhengBuildFooter() {
    var zhengFooter = zhengEl('footer', 'zheng-doc-footer');
    zhengFooter.appendChild(zhengEl('span', '', '郑雯迪 · 24001010525 · 2026'));
    zhengFooter.appendChild(zhengEl('span', '', '后台功能文档 · 共 ' + zhengPages.length + ' 份'));
    zhengRoot.parentNode.insertBefore(zhengFooter, zhengRoot.nextSibling);
  }

  function zhengBuildEmpty() {
    zhengRoot.appendChild(zhengEl('div', 'zheng-doc-empty', '未找到该页面的说明文档，请返回作品集重新选择。'));
    var zhengBack = zhengEl('a', 'zheng-doc-nav__links', '返回作品集');
    zhengBack.href = 'home.html';
    zhengRoot.appendChild(zhengBack);
  }

  function zhengBuildCrumb(zhengPage) {
    var zhengCrumb = zhengEl('nav', 'zheng-doc-crumb');
    var zhengHome = zhengEl('a', '', '作品集');
    zhengHome.href = 'home.html';
    var zhengDocs = zhengEl('a', '', '功能文档');
    zhengDocs.href = 'home.html#docs';
    zhengCrumb.appendChild(zhengHome);
    zhengCrumb.appendChild(zhengEl('i', '', '/'));
    zhengCrumb.appendChild(zhengDocs);
    zhengCrumb.appendChild(zhengEl('i', '', '/'));
    zhengCrumb.appendChild(zhengEl('span', '', zhengPage.no + ' ' + zhengPage.title));
    return zhengCrumb;
  }

  function zhengBuildHero(zhengPage) {
    var zhengHero = zhengEl('section', 'zheng-doc-hero');

    var zhengMain = zhengEl('div', '');
    zhengMain.appendChild(zhengEl('p', 'zheng-doc-eyebrow', 'BACKEND PAGE DOC · ' + zhengPage.no));
    zhengMain.appendChild(zhengEl('h1', '', zhengPage.title));
    zhengMain.appendChild(zhengEl('p', 'zheng-doc-summary', zhengPage.summary));

    var zhengTags = zhengEl('div', 'zheng-doc-tags');
    zhengPage.tags.forEach(function (zhengTag) {
      zhengTags.appendChild(zhengEl('span', '', zhengTag));
    });
    zhengMain.appendChild(zhengTags);

    var zhengCard = zhengEl('aside', 'zheng-doc-herocard');
    zhengCard.appendChild(zhengEl('span', '', 'PAGE'));
    zhengCard.appendChild(zhengEl('code', '', zhengPage.page));
    zhengCard.appendChild(zhengEl('span', '', 'API'));
    zhengCard.appendChild(zhengEl('strong', '', String(zhengPage.apis.length)));
    var zhengOpen = zhengEl('a', '', '打开页面 ↗');
    zhengOpen.href = zhengPage.page;
    zhengCard.appendChild(zhengOpen);

    zhengHero.appendChild(zhengMain);
    zhengHero.appendChild(zhengCard);
    return zhengHero;
  }

  function zhengBuildShot(zhengPage) {
    var zhengFigure = zhengEl('figure', 'zheng-doc-shot');
    var zhengBar = zhengEl('div', 'zheng-doc-shot__bar');
    zhengBar.appendChild(zhengEl('i'));
    zhengBar.appendChild(zhengEl('i'));
    zhengBar.appendChild(zhengEl('i'));
    zhengBar.appendChild(zhengEl('span', '', 'localhost:8525/' + zhengPage.page));

    var zhengImage = zhengEl('img');
    zhengImage.src = zhengPage.screenshot;
    zhengImage.alt = zhengPage.title + '页面截图';
    zhengImage.loading = 'eager';

    zhengFigure.appendChild(zhengBar);
    zhengFigure.appendChild(zhengImage);
    zhengFigure.appendChild(zhengEl('figcaption', '', '页面真实截图 · 1440 × 900 · ' + zhengPage.page));
    return zhengFigure;
  }

  function zhengBuildList(zhengItems) {
    var zhengList = zhengEl('ul', '');
    zhengItems.forEach(function (zhengItem) {
      zhengList.appendChild(zhengEl('li', '', zhengItem));
    });
    return zhengList;
  }

  function zhengBuildGrid(zhengPage) {
    var zhengGrid = zhengEl('div', 'zheng-doc-grid');

    var zhengLeft = zhengEl('section', 'zheng-doc-panel');
    zhengLeft.appendChild(zhengEl('h2', '', '页面说明'));
    zhengLeft.appendChild(zhengEl('p', '', zhengPage.summary));
    zhengLeft.appendChild(zhengEl('h2', '', '核心功能'));
    zhengLeft.appendChild(zhengBuildList(zhengPage.features));

    var zhengRight = zhengEl('section', 'zheng-doc-panel');
    zhengRight.appendChild(zhengEl('h2', '', '接口调用'));

    var zhengApiBox = zhengEl('div', 'zheng-doc-api');
    zhengPage.apis.forEach(function (zhengApi) {
      var zhengRow = zhengEl('div', 'zheng-doc-api__row');
      var zhengMethod = zhengEl(
        'span',
        'zheng-doc-api__method is-' + zhengApi.method.toLowerCase(),
        zhengApi.method
      );
      var zhengBody = zhengEl('div', 'zheng-doc-api__body');
      zhengBody.appendChild(zhengEl('code', '', zhengApi.path));
      zhengBody.appendChild(zhengEl('span', '', zhengApi.desc));
      zhengRow.appendChild(zhengMethod);
      zhengRow.appendChild(zhengBody);
      zhengApiBox.appendChild(zhengRow);
    });
    zhengRight.appendChild(zhengApiBox);

    zhengRight.appendChild(zhengEl('h2', '', '实现要点'));
    zhengRight.appendChild(zhengBuildList(zhengPage.highlights));

    zhengGrid.appendChild(zhengLeft);
    zhengGrid.appendChild(zhengRight);
    return zhengGrid;
  }

  function zhengBuildPager() {
    var zhengPager = zhengEl('nav', 'zheng-doc-pager');
    var zhengPrevious = zhengPages[zhengCurrentIndex - 1];
    var zhengNext = zhengPages[zhengCurrentIndex + 1];

    if (zhengPrevious) {
      var zhengPrevLink = zhengEl('a', 'is-prev');
      zhengPrevLink.href = zhengPrevious.file;
      zhengPrevLink.appendChild(zhengEl('span', '', '← 上一篇'));
      zhengPrevLink.appendChild(zhengEl('b', '', zhengPrevious.title));
      zhengPager.appendChild(zhengPrevLink);
    } else {
      var zhengHomeLink = zhengEl('a', 'is-prev');
      zhengHomeLink.href = 'home.html#docs';
      zhengHomeLink.appendChild(zhengEl('span', '', '← 返回'));
      zhengHomeLink.appendChild(zhengEl('b', '', '功能文档总览'));
      zhengPager.appendChild(zhengHomeLink);
    }

    if (zhengNext) {
      var zhengNextLink = zhengEl('a', 'is-next');
      zhengNextLink.href = zhengNext.file;
      zhengNextLink.appendChild(zhengEl('span', '', '下一篇 →'));
      zhengNextLink.appendChild(zhengEl('b', '', zhengNext.title));
      zhengPager.appendChild(zhengNextLink);
    } else {
      var zhengEndLink = zhengEl('a', 'is-next');
      zhengEndLink.href = 'home.html#docs';
      zhengEndLink.appendChild(zhengEl('span', '', '已是最后一篇 →'));
      zhengEndLink.appendChild(zhengEl('b', '', '返回功能文档'));
      zhengPager.appendChild(zhengEndLink);
    }

    return zhengPager;
  }

  function zhengBuildActions(zhengPage) {
    var zhengActions = zhengEl('div', 'zheng-doc-actions');
    var zhengOpen = zhengEl('a', 'is-primary', '打开页面');
    zhengOpen.href = zhengPage.page;
    var zhengBack = zhengEl('a', '', '返回功能文档');
    zhengBack.href = 'home.html#docs';
    zhengActions.appendChild(zhengOpen);
    zhengActions.appendChild(zhengBack);
    return zhengActions;
  }

  zhengBuildHeader();

  if (zhengCurrentIndex < 0) {
    zhengBuildEmpty();
  } else {
    var zhengPage = zhengPages[zhengCurrentIndex];
    document.title = zhengPage.title + ' · 后台功能文档 | 茶韵千年';
    zhengRoot.appendChild(zhengBuildCrumb(zhengPage));
    zhengRoot.appendChild(zhengBuildHero(zhengPage));
    zhengRoot.appendChild(zhengBuildShot(zhengPage));
    zhengRoot.appendChild(zhengBuildGrid(zhengPage));
    zhengRoot.appendChild(zhengBuildPager());
    zhengRoot.appendChild(zhengBuildActions(zhengPage));
  }

  zhengBuildFooter();
})();
