/* ============ 外贸快车 · 泉州授权代理 | 公共脚本 ============ */
document.addEventListener('DOMContentLoaded', function () {
  // 桌面下拉菜单（点击/触屏兼容）
  document.querySelectorAll('.menu-item.has-sub').forEach(function (item) {
    var trigger = item.querySelector('a');
    if (trigger) {
      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        var isOpen = item.classList.contains('open');
        document.querySelectorAll('.menu-item.has-sub').forEach(function (x) { x.classList.remove('open'); });
        if (!isOpen) item.classList.add('open');
      });
    }
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.menu-item.has-sub')) {
      document.querySelectorAll('.menu-item.has-sub').forEach(function (x) { x.classList.remove('open'); });
    }
  });

  // 移动端菜单
  var burger = document.getElementById('burger');
  var menu = document.getElementById('mobileMenu');
  if (burger && menu) {
    burger.addEventListener('click', function () { menu.classList.toggle('show'); });
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () { menu.classList.remove('show'); });
    });
  }

  // 首页海报轮播
  var track = document.getElementById('carTrack');
  if (track) {
    var slides = track.querySelectorAll('.carousel-slide');
    var dots = document.querySelectorAll('.car-dots i');
    var idx = 0;
    var timer;
    function go(n) {
      idx = (n + slides.length) % slides.length;
      track.style.transform = 'translateX(-' + (idx * 100) + '%)';
      dots.forEach(function (d, i) { d.classList.toggle('on', i === idx); });
    }
    function play() { timer = setInterval(function () { go(idx + 1); }, 5000); }
    function stop() { clearInterval(timer); }
    var prev = document.querySelector('.car-prev');
    var next = document.querySelector('.car-next');
    if (prev) prev.addEventListener('click', function () { go(idx - 1); stop(); play(); });
    if (next) next.addEventListener('click', function () { go(idx + 1); stop(); play(); });
    dots.forEach(function (d, i) { d.addEventListener('click', function () { go(i); stop(); play(); }); });
    var car = document.querySelector('.carousel');
    if (car) { car.addEventListener('mouseenter', stop); car.addEventListener('mouseleave', play); }
    go(0); play();
  }

  // 海报灯箱放大
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('img');
    var cap = lb.querySelector('.lightbox-cap');
    document.querySelectorAll('[data-zoom]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        lbImg.src = el.getAttribute('data-zoom');
        if (cap) cap.textContent = el.getAttribute('data-title') || '';
        lb.classList.add('show');
      });
    });
    lb.addEventListener('click', function () { lb.classList.remove('show'); });
  }

  // 询盘表单（Formsubmit 真实提交）
  var form = document.getElementById('leadForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = form.querySelector('button[type=submit]');
      var old = btn ? btn.textContent : '';
      if (btn) { btn.textContent = '提交中…'; btn.disabled = true; }
      var data = new FormData(form);
      fetch(form.action, { method: 'POST', body: data, headers: { 'Accept': 'application/json' } })
        .then(function (r) { if (r.ok) return true; throw new Error('fail'); })
        .then(function () {
          var box = document.createElement('div');
          box.style.cssText = 'padding:22px;text-align:center;background:#eefaf3;border:1px solid #bfe6cf;border-radius:10px;color:#1a7a4a;font-size:15px;line-height:1.8';
          box.innerHTML = '<b style="font-size:17px">✓ 提交成功，感谢您的咨询！</b><br>专属顾问将在 24 小时内与您联系。<br>急事可直接拨打 <b>130 3088 2085</b>（陈纪阳，微信同号）。';
          form.innerHTML = box;
        })
        .catch(function () {
          if (btn) { btn.textContent = old; btn.disabled = false; }
          alert('提交未成功，请直接拨打 130 3088 2085 联系陈纪阳，或稍后重试。');
        });
    });
  }
});
