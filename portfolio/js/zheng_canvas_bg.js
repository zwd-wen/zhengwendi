/**
 * 姓名：郑雯迪 | 学号：24001010525 |
 * 时间：2026-11-11 | 大模型：DeepSeek-V4.1-Flash
 *
 * 说明：首页 canvas 粒子背景动画。粒子缓慢漂浮，邻近粒子之间连线，
 *      鼠标附近产生高亮吸附效果；自适应窗口尺寸与设备像素比。
 */
(function () {
  'use strict';

  const zhengCanvas = document.getElementById('zheng-bg-canvas');
  if (!zhengCanvas) {
    console.error('[zheng] 未找到 #zheng-bg-canvas，背景动画未启动');
    return;
  }

  const zhengCtx = zhengCanvas.getContext('2d');
  const zhengReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const ZHENG_LINK_DISTANCE = 148;
  const ZHENG_POINTER_DISTANCE = 190;
  const ZHENG_LEAF = '164, 201, 143';
  const ZHENG_AMBER = '200, 169, 122';

  const zhengPointer = { zhengX: -9999, zhengY: -9999 };

  let zhengParticles = [];
  let zhengWidth = 0;
  let zhengHeight = 0;

  /* 重置画布尺寸（含高分屏适配） */
  function zhengResetCanvas() {
    const zhengDpr = Math.min(window.devicePixelRatio || 1, 2);
    zhengWidth = window.innerWidth;
    zhengHeight = window.innerHeight;
    zhengCanvas.width = Math.floor(zhengWidth * zhengDpr);
    zhengCanvas.height = Math.floor(zhengHeight * zhengDpr);
    zhengCanvas.style.width = zhengWidth + 'px';
    zhengCanvas.style.height = zhengHeight + 'px';
    zhengCtx.setTransform(zhengDpr, 0, 0, zhengDpr, 0, 0);
  }

  /* 按面积生成粒子 */
  function zhengCreateParticles() {
    const zhengTotal = Math.max(34, Math.min(120, Math.round((zhengWidth * zhengHeight) / 16000)));
    zhengParticles = Array.from({ length: zhengTotal }, function () {
      return {
        zhengX: Math.random() * zhengWidth,
        zhengY: Math.random() * zhengHeight,
        zhengVx: (Math.random() - 0.5) * 0.34,
        zhengVy: (Math.random() - 0.5) * 0.34,
        zhengRadius: Math.random() * 1.5 + 0.7,
        zhengAmber: Math.random() > 0.78
      };
    });
  }

  /* 粒子运动与边界回弹 */
  function zhengStep() {
    zhengParticles.forEach(function (zhengParticle) {
      zhengParticle.zhengX += zhengParticle.zhengVx;
      zhengParticle.zhengY += zhengParticle.zhengVy;

      if (zhengParticle.zhengX < 0 || zhengParticle.zhengX > zhengWidth) {
        zhengParticle.zhengVx *= -1;
      }
      if (zhengParticle.zhengY < 0 || zhengParticle.zhengY > zhengHeight) {
        zhengParticle.zhengVy *= -1;
      }
    });
  }

  /* 绘制连线与粒子 */
  function zhengDraw() {
    zhengCtx.clearRect(0, 0, zhengWidth, zhengHeight);

    for (let zhengI = 0; zhengI < zhengParticles.length; zhengI += 1) {
      const zhengA = zhengParticles[zhengI];

      for (let zhengJ = zhengI + 1; zhengJ < zhengParticles.length; zhengJ += 1) {
        const zhengB = zhengParticles[zhengJ];
        const zhengDx = zhengA.zhengX - zhengB.zhengX;
        const zhengDy = zhengA.zhengY - zhengB.zhengY;
        const zhengDistance = Math.hypot(zhengDx, zhengDy);

        if (zhengDistance < ZHENG_LINK_DISTANCE) {
          const zhengAlpha = (1 - zhengDistance / ZHENG_LINK_DISTANCE) * 0.34;
          zhengCtx.strokeStyle = 'rgba(' + ZHENG_LEAF + ', ' + zhengAlpha.toFixed(3) + ')';
          zhengCtx.lineWidth = 0.8;
          zhengCtx.beginPath();
          zhengCtx.moveTo(zhengA.zhengX, zhengA.zhengY);
          zhengCtx.lineTo(zhengB.zhengX, zhengB.zhengY);
          zhengCtx.stroke();
        }
      }

      /* 鼠标交互：靠近指针的粒子与指针连线 */
      const zhengPointerDistance = Math.hypot(zhengA.zhengX - zhengPointer.zhengX, zhengA.zhengY - zhengPointer.zhengY);
      if (zhengPointerDistance < ZHENG_POINTER_DISTANCE) {
        const zhengPointerAlpha = (1 - zhengPointerDistance / ZHENG_POINTER_DISTANCE) * 0.5;
        zhengCtx.strokeStyle = 'rgba(' + ZHENG_AMBER + ', ' + zhengPointerAlpha.toFixed(3) + ')';
        zhengCtx.lineWidth = 0.9;
        zhengCtx.beginPath();
        zhengCtx.moveTo(zhengA.zhengX, zhengA.zhengY);
        zhengCtx.lineTo(zhengPointer.zhengX, zhengPointer.zhengY);
        zhengCtx.stroke();
      }

      /* 粒子本体 */
      zhengCtx.beginPath();
      zhengCtx.arc(zhengA.zhengX, zhengA.zhengY, zhengA.zhengRadius, 0, Math.PI * 2);
      zhengCtx.fillStyle = zhengA.zhengAmber
        ? 'rgba(' + ZHENG_AMBER + ', 0.62)'
        : 'rgba(' + ZHENG_LEAF + ', 0.72)';
      zhengCtx.fill();
    }
  }

  function zhengLoop() {
    zhengStep();
    zhengDraw();
    window.requestAnimationFrame(zhengLoop);
  }

  function zhengHandleResize() {
    zhengResetCanvas();
    zhengCreateParticles();
    zhengDraw();
  }

  window.addEventListener('resize', zhengHandleResize);
  window.addEventListener('pointermove', function (zhengEvent) {
    zhengPointer.zhengX = zhengEvent.clientX;
    zhengPointer.zhengY = zhengEvent.clientY;
  });
  window.addEventListener('pointerleave', function () {
    zhengPointer.zhengX = -9999;
    zhengPointer.zhengY = -9999;
  });

  zhengResetCanvas();
  zhengCreateParticles();
  console.log('[zheng] 首页 canvas 背景动画已启动', {
    zhengParticleCount: zhengParticles.length,
    zhengReducedMotion: zhengReducedMotion
  });

  if (zhengReducedMotion) {
    zhengDraw();
  } else {
    window.requestAnimationFrame(zhengLoop);
  }
})();
