/**
 * 姓名：郑雯迪 | 学号：24001010525 |
 * 时间：2026-11-26 | 大模型：DeepSeek-V4.1-Flash
 *
 * 说明：简历页交互脚本。
 * - Canvas 粒子连线背景（支持鼠标交互、DPR 适配、页面隐藏暂停）
 * - 章节滚动入场动画与目录高亮
 * - 打印 / 导出 PDF
 */
(function () {
  'use strict';

  var zhengCanvas = document.getElementById('zheng-resume-canvas');
  var zhengContext = zhengCanvas.getContext('2d');
  var zhengReduceMotion = window.matchMedia
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var zhengParticles = [];
  var zhengWidth = 0;
  var zhengHeight = 0;
  var zhengDpr = 1;
  var zhengFrame = null;
  var zhengMouse = { x: -9999, y: -9999 };

  function zhengResize() {
    zhengDpr = Math.min(window.devicePixelRatio || 1, 2);
    zhengWidth = window.innerWidth;
    zhengHeight = window.innerHeight;
    zhengCanvas.width = Math.floor(zhengWidth * zhengDpr);
    zhengCanvas.height = Math.floor(zhengHeight * zhengDpr);
    zhengCanvas.style.width = zhengWidth + 'px';
    zhengCanvas.style.height = zhengHeight + 'px';
    zhengContext.setTransform(zhengDpr, 0, 0, zhengDpr, 0, 0);
    zhengBuildParticles();
  }

  function zhengBuildParticles() {
    var zhengCount = Math.min(88, Math.floor(zhengWidth * zhengHeight / 16000));
    zhengParticles = [];
    for (var zhengIndex = 0; zhengIndex < zhengCount; zhengIndex += 1) {
      zhengParticles.push({
        x: Math.random() * zhengWidth,
        y: Math.random() * zhengHeight,
        vx: (Math.random() - 0.5) * 0.24,
        vy: (Math.random() - 0.5) * 0.24,
        r: Math.random() * 1.3 + 0.5,
        gold: Math.random() > 0.72
      });
    }
  }

  function zhengDraw() {
    zhengContext.clearRect(0, 0, zhengWidth, zhengHeight);

    for (var zhengIndex = 0; zhengIndex < zhengParticles.length; zhengIndex += 1) {
      var zhengParticle = zhengParticles[zhengIndex];

      if (!zhengReduceMotion) {
        zhengParticle.x += zhengParticle.vx;
        zhengParticle.y += zhengParticle.vy;

        if (zhengParticle.x < -20) zhengParticle.x = zhengWidth + 20;
        if (zhengParticle.x > zhengWidth + 20) zhengParticle.x = -20;
        if (zhengParticle.y < -20) zhengParticle.y = zhengHeight + 20;
        if (zhengParticle.y > zhengHeight + 20) zhengParticle.y = -20;

        var zhengDxMouse = zhengParticle.x - zhengMouse.x;
        var zhengDyMouse = zhengParticle.y - zhengMouse.y;
        var zhengMouseDist = Math.sqrt(zhengDxMouse * zhengDxMouse + zhengDyMouse * zhengDyMouse);
        if (zhengMouseDist < 110 && zhengMouseDist > 0.01) {
          zhengParticle.x += (zhengDxMouse / zhengMouseDist) * 0.35;
          zhengParticle.y += (zhengDyMouse / zhengMouseDist) * 0.35;
        }
      }

      zhengContext.beginPath();
      zhengContext.arc(zhengParticle.x, zhengParticle.y, zhengParticle.r, 0, Math.PI * 2);
      zhengContext.fillStyle = zhengParticle.gold
        ? 'rgba(216, 184, 119, 0.55)'
        : 'rgba(164, 201, 143, 0.42)';
      zhengContext.fill();
    }

    for (var zhengA = 0; zhengA < zhengParticles.length; zhengA += 1) {
      for (var zhengB = zhengA + 1; zhengB < zhengParticles.length; zhengB += 1) {
        var zhengFirst = zhengParticles[zhengA];
        var zhengSecond = zhengParticles[zhengB];
        var zhengDx = zhengFirst.x - zhengSecond.x;
        var zhengDy = zhengFirst.y - zhengSecond.y;
        var zhengDistance = zhengDx * zhengDx + zhengDy * zhengDy;

        if (zhengDistance < 120 * 120) {
          var zhengAlpha = (1 - Math.sqrt(zhengDistance) / 120) * 0.13;
          zhengContext.beginPath();
          zhengContext.moveTo(zhengFirst.x, zhengFirst.y);
          zhengContext.lineTo(zhengSecond.x, zhengSecond.y);
          zhengContext.strokeStyle = 'rgba(164, 201, 143, ' + zhengAlpha.toFixed(3) + ')';
          zhengContext.lineWidth = 0.7;
          zhengContext.stroke();
        }
      }
    }

    if (!zhengReduceMotion) {
      zhengFrame = window.requestAnimationFrame(zhengDraw);
    }
  }

  function zhengStartCanvas() {
    zhengResize();
    zhengDraw();

    var zhengResizeTimer = null;
    window.addEventListener('resize', function () {
      window.clearTimeout(zhengResizeTimer);
      zhengResizeTimer = window.setTimeout(zhengResize, 180);
    });

    window.addEventListener('mousemove', function (zhengEvent) {
      zhengMouse.x = zhengEvent.clientX;
      zhengMouse.y = zhengEvent.clientY;
    });

    window.addEventListener('mouseleave', function () {
      zhengMouse.x = -9999;
      zhengMouse.y = -9999;
    });

    document.addEventListener('visibilitychange', function () {
      if (zhengReduceMotion) return;
      if (document.hidden) {
        window.cancelAnimationFrame(zhengFrame);
      } else {
        window.cancelAnimationFrame(zhengFrame);
        zhengDraw();
      }
    });
  }

  /* 入场动画 */
  function zhengSetupReveal() {
    var zhengTargets = document.querySelectorAll('[data-reveal]');
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(zhengTargets, function (zhengTarget) {
        zhengTarget.classList.add('is-visible');
      });
      return;
    }

    var zhengRevealObserver = new IntersectionObserver(function (zhengEntries) {
      zhengEntries.forEach(function (zhengEntry) {
        if (!zhengEntry.isIntersecting) return;
        zhengEntry.target.classList.add('is-visible');
        zhengRevealObserver.unobserve(zhengEntry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    Array.prototype.forEach.call(zhengTargets, function (zhengTarget) {
      zhengRevealObserver.observe(zhengTarget);
    });
  }

  /* 目录高亮 */
  function zhengSetupToc() {
    var zhengLinks = Array.prototype.slice.call(document.querySelectorAll('.zheng-resume-toc a'));
    var zhengSections = zhengLinks.map(function (zhengLink) {
      return document.querySelector(zhengLink.getAttribute('href'));
    }).filter(Boolean);

    if (!('IntersectionObserver' in window) || !zhengSections.length) return;

    var zhengTocObserver = new IntersectionObserver(function (zhengEntries) {
      zhengEntries.forEach(function (zhengEntry) {
        if (!zhengEntry.isIntersecting) return;
        zhengLinks.forEach(function (zhengLink) {
          zhengLink.classList.toggle(
            'is-active',
            zhengLink.getAttribute('href') === '#' + zhengEntry.target.id
          );
        });
      });
    }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });

    zhengSections.forEach(function (zhengSection) {
      zhengTocObserver.observe(zhengSection);
    });
  }

  /* 打印 */
  function zhengSetupPrint() {
    var zhengPrint = document.getElementById('zheng-resume-print');
    if (!zhengPrint) return;
    zhengPrint.addEventListener('click', function () {
      window.print();
    });
  }

  zhengStartCanvas();
  zhengSetupReveal();
  zhengSetupToc();
  zhengSetupPrint();
  console.log('[zheng][简历] 页面初始化完成，Canvas 粒子数：' + zhengParticles.length);
})();
