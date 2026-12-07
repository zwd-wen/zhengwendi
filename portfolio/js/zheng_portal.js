/**
 * 姓名：郑雯迪 | 学号：24001010525 |
 * 时间：2026-11-26 | 大模型：DeepSeek-V4.1-Flash
 *
 * 说明：作品集首页脚本。
 * - 渲染 13 张后台功能文档卡片
 * - 首屏与区块滚动入场动画
 * 不发起任何后台接口请求。
 */
(function () {
  'use strict';

  var zhengPages = window.ZHENG_DOC_PAGES || [];
  var zhengGrid = document.getElementById('zheng-docs-grid');

  function zhengEl(zhengTag, zhengClass, zhengText) {
    var zhengNode = document.createElement(zhengTag);
    if (zhengClass) zhengNode.className = zhengClass;
    if (zhengText !== undefined) zhengNode.textContent = zhengText;
    return zhengNode;
  }

  function zhengRenderDocs() {
    if (!zhengGrid) return;

    zhengPages.forEach(function (zhengPage) {
      var zhengCard = zhengEl('a', 'zheng-portal-doc');
      zhengCard.href = zhengPage.file;

      var zhengMedia = zhengEl('div', 'zheng-portal-doc__media');
      var zhengImage = zhengEl('img');
      zhengImage.src = zhengPage.screenshot;
      zhengImage.alt = zhengPage.title + '页面截图';
      zhengImage.loading = 'lazy';
      zhengMedia.appendChild(zhengImage);
      zhengMedia.appendChild(zhengEl('span', 'zheng-portal-doc__no', zhengPage.no));

      var zhengBody = zhengEl('div', 'zheng-portal-doc__body');
      zhengBody.appendChild(zhengEl('h3', '', zhengPage.title));
      zhengBody.appendChild(zhengEl('p', '', zhengPage.summary));

      var zhengFoot = zhengEl('div', 'zheng-portal-doc__foot');
      zhengFoot.appendChild(zhengEl('span', 'zheng-portal-doc__tag', 'Node.js API'));
      zhengFoot.appendChild(zhengEl('span', 'zheng-portal-doc__more', '查看说明 →'));
      zhengBody.appendChild(zhengFoot);

      zhengCard.appendChild(zhengMedia);
      zhengCard.appendChild(zhengBody);
      zhengGrid.appendChild(zhengCard);
    });
  }

  function zhengSetupReveal() {
    var zhengTargets = document.querySelectorAll('.zheng-portal-reveal');

    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(zhengTargets, function (zhengTarget) {
        zhengTarget.classList.add('is-visible');
      });
      return;
    }

    var zhengObserver = new IntersectionObserver(function (zhengEntries) {
      zhengEntries.forEach(function (zhengEntry) {
        if (!zhengEntry.isIntersecting) return;
        zhengEntry.target.classList.add('is-visible');
        zhengObserver.unobserve(zhengEntry.target);
      });
    }, { threshold: 0.06, rootMargin: '0px 0px -50px 0px' });

    Array.prototype.forEach.call(zhengTargets, function (zhengTarget) {
      zhengObserver.observe(zhengTarget);
    });
  }

  zhengRenderDocs();
  zhengSetupReveal();
  console.log('[zheng][作品集] 文档卡片渲染完成：' + zhengPages.length + ' 份');
})();
