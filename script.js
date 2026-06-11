/* =============================================
   FORAM WATCH HOUSE — JAVASCRIPT
   Slider, Cart, Filters, Animations
   ============================================= */

'use strict';

// ============================================
// HERO SLIDER
// ============================================
(function () {
  const wrapper   = document.getElementById('slidesWrapper');
  const prevBtn   = document.getElementById('prevSlide');
  const nextBtn   = document.getElementById('nextSlide');
  const dots      = document.querySelectorAll('.dot');
  const totalSlides = 3;
  let current = 0;
  let autoTimer = null;

  function goTo(idx) {
    current = (idx + totalSlides) % totalSlides;
    wrapper.style.transform = `translateX(-${current * 100}%)`;
    dots.forEach((d, i) => d.classList.toggle('active', i === current));
    resetAuto();
  }

  function resetAuto() {
    clearInterval(autoTimer);
    autoTimer = setInterval(() => goTo(current + 1), 5500);
  }

  prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn.addEventListener('click', () => goTo(current + 1));
  dots.forEach(d => d.addEventListener('click', () => goTo(+d.dataset.index)));

  // Touch / swipe support
  let touchStartX = 0;
  wrapper.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
  wrapper.addEventListener('touchend', e => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 50) goTo(diff > 0 ? current + 1 : current - 1);
  }, { passive: true });

  resetAuto();
})();


// ============================================
// TRENDING PRODUCT SLIDER
// ============================================
(function () {
  const slider    = document.getElementById('trendSlider');
  const prevBtn   = document.getElementById('trendPrev');
  const nextBtn   = document.getElementById('trendNext');
  const dotsWrap  = document.getElementById('trendDots');
  const cards     = slider.querySelectorAll('.trend-card');
  const total     = cards.length;
  let current     = 0;
  let visibleCount = getVisibleCount();
  let maxIndex    = Math.ceil(total / visibleCount) - 1;

  function getVisibleCount() {
    if (window.innerWidth <= 480) return 1;
    if (window.innerWidth <= 768) return 2;
    return 4;
  }

  function buildDots() {
    dotsWrap.innerHTML = '';
    maxIndex = Math.ceil(total / visibleCount) - 1;
    for (let i = 0; i <= maxIndex; i++) {
      const d = document.createElement('span');
      d.className = 'dot' + (i === current ? ' active' : '');
      d.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(d);
    }
  }

  function goTo(idx) {
    current = Math.max(0, Math.min(idx, maxIndex));
    const cardWidth = cards[0].offsetWidth + 24; // gap = 24
    slider.style.transform = `translateX(-${current * visibleCount * cardWidth}px)`;
    document.querySelectorAll('#trendDots .dot').forEach((d, i) =>
      d.classList.toggle('active', i === current));
  }

  prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn.addEventListener('click', () => goTo(current + 1));

  let touchStartX = 0;
  slider.addEventListener('touchstart', e => { touchStartX = e.touches[0].clientX; }, { passive: true });
  slider.addEventListener('touchend', e => {
    const diff = touchStartX - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) goTo(diff > 0 ? current + 1 : current - 1);
  }, { passive: true });

  window.addEventListener('resize', () => {
    visibleCount = getVisibleCount();
    current = 0;
    slider.style.transform = 'translateX(0)';
    buildDots();
  });

  buildDots();
})();


// ============================================
// STICKY HEADER
// ============================================
(function () {
  const header = document.getElementById('header');
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });
})();


// ============================================
// MOBILE NAV
// ============================================
(function () {
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');

  hamburger.addEventListener('click', () => {
    navLinks.classList.toggle('open');
    hamburger.textContent = navLinks.classList.contains('open') ? '✕' : '☰';
  });

  // Close nav when a link is clicked
  navLinks.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      hamburger.textContent = '☰';
    });
  });

  // Active nav on scroll
  const sections = document.querySelectorAll('section[id], header[id]');
  const links    = document.querySelectorAll('.nav-link');

  window.addEventListener('scroll', () => {
    let currId = '';
    sections.forEach(sec => {
      if (window.scrollY >= sec.offsetTop - 120) currId = sec.id;
    });
    links.forEach(l => {
      l.classList.toggle('active', l.getAttribute('href') === '#' + currId);
    });
  }, { passive: true });
})();


// ============================================
// CART SYSTEM
// ============================================
const Cart = (function () {
  let items = [];

  const cartSidebar  = document.getElementById('cartSidebar');
  const cartOverlay  = document.getElementById('cartOverlay');
  const cartItemsEl  = document.getElementById('cartItems');
  const cartFooterEl = document.getElementById('cartFooter');
  const cartCountEl  = document.getElementById('cartCount');
  const cartTotalEl  = document.getElementById('cartTotal');
  const cartBtn      = document.getElementById('cartBtn');
  const closeCart    = document.getElementById('closeCart');
  const checkoutBtn  = document.querySelector('.checkout-btn');

  // Load cart from sessionStorage on initialization
  function loadFromStorage() {
    const stored = sessionStorage.getItem('foramCart');
    if (stored) {
      try {
        items = JSON.parse(stored);
      } catch (e) {
        items = [];
      }
    }
  }

  // Save cart to sessionStorage
  function saveToStorage() {
    sessionStorage.setItem('foramCart', JSON.stringify(items));
  }

  function open()  {
    cartSidebar.classList.add('active');
    cartOverlay.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    cartSidebar.classList.remove('active');
    cartOverlay.classList.remove('active');
    document.body.style.overflow = '';
  }

  function addItem(name, price) {
    const existing = items.find(i => i.name === name);
    if (existing) {
      existing.qty++;
    } else {
      items.push({ name, price: parseInt(price), qty: 1 });
    }
    saveToStorage();
    render();
    showToast(`✦ "${name}" added to cart`);
    animateCartIcon();
  }

  function removeItem(name) {
    items = items.filter(i => i.name !== name);
    saveToStorage();
    render();
  }

  function changeQty(name, delta) {
    const item = items.find(i => i.name === name);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) removeItem(name);
    else {
      saveToStorage();
      render();
    }
  }

  function getTotal() {
    return items.reduce((sum, i) => sum + i.price * i.qty, 0);
  }

  function getTotalCount() {
    return items.reduce((sum, i) => sum + i.qty, 0);
  }

  function render() {
    const count = getTotalCount();
    cartCountEl.textContent = count;
    cartCountEl.style.display = count > 0 ? 'grid' : 'none';

    if (items.length === 0) {
      cartItemsEl.innerHTML = `
        <div class="cart-empty">
          <span>🛒</span>
          <p>Your cart is empty</p>
          <a href="#catalog" class="btn-primary" id="shopNowBtn">Shop Now</a>
        </div>`;
      cartFooterEl.style.display = 'none';
      document.getElementById('shopNowBtn').addEventListener('click', close);
    } else {
      cartFooterEl.style.display = 'block';
      cartTotalEl.textContent = `₹${getTotal().toLocaleString('en-IN')}`;
      cartItemsEl.innerHTML = items.map(item => `
        <div class="cart-item-row">
          <div class="cart-item-img">♛</div>
          <div class="cart-item-info">
            <h5>${escapeHtml(item.name)}</h5>
            <span class="cart-item-price">₹${(item.price * item.qty).toLocaleString('en-IN')}</span>
          </div>
          <div class="cart-item-qty">
            <button class="qty-btn" data-action="dec" data-name="${escapeHtml(item.name)}">−</button>
            <span class="qty-num">${item.qty}</span>
            <button class="qty-btn" data-action="inc" data-name="${escapeHtml(item.name)}">+</button>
          </div>
          <button class="remove-btn" data-name="${escapeHtml(item.name)}" title="Remove">✕</button>
        </div>
      `).join('');

      cartItemsEl.querySelectorAll('.qty-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          changeQty(btn.dataset.name, btn.dataset.action === 'inc' ? 1 : -1);
        });
      });

      cartItemsEl.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', () => removeItem(btn.dataset.name));
      });
    }
  }

  function animateCartIcon() {
    cartBtn.style.transform = 'scale(1.35)';
    cartBtn.style.color = 'var(--gold-dark)';
    setTimeout(() => {
      cartBtn.style.transform = '';
      cartBtn.style.color = '';
    }, 320);
  }

  // Sanitize user data before inserting into DOM
  function escapeHtml(str) {
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  cartBtn.addEventListener('click', open);
  closeCart.addEventListener('click', close);
  cartOverlay.addEventListener('click', close);

  // Checkout button
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (items.length > 0) {
        window.location.href = 'checkout.html';
      } else {
        showToast('✦ Add items to cart before checkout');
      }
    });
  }

  loadFromStorage();
  render();
  return { addItem };
})();


// ============================================
// ADD TO CART BUTTONS
// ============================================
document.addEventListener('click', function (e) {
  const btn = e.target.closest('.add-cart-btn');
  if (!btn) return;
  const name  = btn.dataset.name;
  const price = btn.dataset.price;
  if (name && price) Cart.addItem(name, price);
});


// ============================================
// PRODUCT FILTER (CATALOG)
// ============================================
(function () {
  const filterBtns = document.querySelectorAll('.filter-btn');
  const cards      = document.querySelectorAll('.product-card');

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.dataset.filter;
      cards.forEach((card, i) => {
        const match = filter === 'all' || card.dataset.category === filter;
        card.style.animationDelay = match ? `${i * 0.06}s` : '0s';
        card.classList.toggle('hidden', !match);
        if (match) {
          card.style.animation = 'none';
          requestAnimationFrame(() => {
            card.style.animation = `fadeInUp 0.5s ease ${i * 0.06}s both`;
          });
        }
      });
    });
  });
})();


// ============================================
// LOAD MORE PRODUCTS
// ============================================
(function () {
  const btn = document.getElementById('loadMoreBtn');
  if (!btn) return;
  let clicked = 0;

  const moreProducts = [
    { cat: 'luxury',   name: 'Platinum Luxury Watch',       price: '25,999', img: 'p-img-1' },
    { cat: 'automatic',  name: 'Mechanical Automatic Watch',         price: '18,499', img: 'p-img-7' },
    { cat: 'smart',  name: 'Fitness Smartwatch Pro',      price: '7,999',   img: 'p-img-3' },
    { cat: 'quartz',     name: 'Minimalist Quartz Watch',         price: '3,499',   img: 'p-img-4' },
    { cat: 'vintage',    name: 'Antique Railway Watch',       price: '12,999', img: 'p-img-5' },
    { cat: 'luxury',   name: 'Diamond Encrusted Watch',    price: '45,999',   img: 'p-img-6' },
  ];

  btn.addEventListener('click', () => {
    if (clicked >= moreProducts.length) {
      btn.textContent = 'No More Products';
      btn.disabled = true;
      return;
    }

    const grid = document.getElementById('productsGrid');
    const batch = moreProducts.slice(clicked, clicked + 3);

    batch.forEach((p, i) => {
      const card = document.createElement('div');
      card.className = 'product-card';
      card.dataset.category = p.cat;
      card.style.animationDelay = `${i * 0.1}s`;
      card.innerHTML = `
        <div class="product-img-wrap">
          <div class="product-img ${p.img}"></div>
          <div class="product-actions">
            <button class="p-action-btn wishlist-btn" title="Wishlist">♡</button>
            <button class="p-action-btn quick-view-btn" title="Quick View">⊕</button>
          </div>
        </div>
        <div class="product-info">
          <span class="product-cat">${p.cat.charAt(0).toUpperCase() + p.cat.slice(1)}</span>
          <h4 class="product-name">${p.name}</h4>
          <div class="product-rating">★★★★★ <span>(${20 + Math.floor(Math.random() * 60)})</span></div>
          <div class="product-price">
            <span class="price-new">₹${p.price}</span>
          </div>
          <button class="add-cart-btn" data-name="${p.name}" data-price="${p.price.replace(',', '')}">Add to Cart</button>
        </div>`;
      grid.appendChild(card);
    });

    clicked += batch.length;
    if (clicked >= moreProducts.length) {
      btn.textContent = 'All Products Loaded';
      btn.disabled = true;
    }
  });
})();


// ============================================
// STATS COUNTER ANIMATION
// ============================================
(function () {
  const stats   = document.querySelectorAll('.stat-num');
  let animated  = false;

  function animateStats() {
    stats.forEach(el => {
      const target = +el.dataset.target;
      const duration = 1800;
      const step = target / (duration / 16);
      let current = 0;
      const timer = setInterval(() => {
        current += step;
        if (current >= target) {
          el.textContent = target.toLocaleString('en-IN');
          clearInterval(timer);
        } else {
          el.textContent = Math.floor(current).toLocaleString('en-IN');
        }
      }, 16);
    });
  }

  const observer = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && !animated) {
      animated = true;
      animateStats();
    }
  }, { threshold: 0.3 });

  const statsBar = document.querySelector('.stats-bar');
  if (statsBar) observer.observe(statsBar);
})();


// ============================================
// SCROLL REVEAL ANIMATIONS
// ============================================
(function () {
  const revealEls = document.querySelectorAll(
    '.product-card, .trend-card, .testimonial-card, .collection-card, .about-content, .contact-wrap, .stat-item'
  );

  revealEls.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  revealEls.forEach(el => observer.observe(el));
})();


// ============================================
// WISHLIST TOGGLE
// ============================================
document.addEventListener('click', function (e) {
  const btn = e.target.closest('.wishlist-btn');
  if (!btn) return;
  const active = btn.classList.toggle('wished');
  btn.textContent = active ? '♥' : '♡';
  btn.style.color  = active ? '#e74c3c' : '';
  btn.style.background = active ? '#fff5f5' : '';
  showToast(active ? '♥ Added to Wishlist' : '♡ Removed from Wishlist');
});


// ============================================
// QUICK VIEW
// ============================================
document.addEventListener('click', function (e) {
  const btn = e.target.closest('.quick-view-btn');
  if (!btn) return;
  const card = btn.closest('.product-card, .trend-card');
  if (!card) return;
  const name  = card.querySelector('.product-name, h4')?.textContent || 'Product';
  const price = card.querySelector('.price-new, .trend-price')?.textContent || '';
  const cat   = card.querySelector('.product-cat')?.textContent || '';
  const rating = card.querySelector('.product-rating')?.textContent?.trim() || '★★★★★';

  // Simple modal
  const modal = document.createElement('div');
  modal.className = 'qv-modal';
  modal.innerHTML = `
    <div class="qv-inner">
      <button class="qv-close">✕</button>
      <div class="qv-img"></div>
      <div class="qv-info">
        <span class="product-cat">${cat}</span>
        <h2 class="section-title" style="font-size:1.6rem;margin:10px 0">${name}</h2>
        <div class="product-rating">${rating}</div>
        <p class="price-new" style="font-size:1.6rem;margin:12px 0">${price}</p>
        <p style="color:var(--text-light);font-size:.88rem;line-height:1.7;margin-bottom:20px">
          Handcrafted with 22K gold plating. Nickel-free and hypoallergenic.
          Perfect for daily wear and special occasions.
        </p>
        <button class="btn-primary add-cart-btn"
          data-name="${name}"
          data-price="${price.replace('₹','').replace(',','').trim()}">
          Add to Cart
        </button>
      </div>
    </div>`;

  document.body.appendChild(modal);
  requestAnimationFrame(() => modal.classList.add('qv-open'));

  const closeModal = () => {
    modal.classList.remove('qv-open');
    setTimeout(() => modal.remove(), 350);
  };

  modal.querySelector('.qv-close').addEventListener('click', closeModal);
  modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
});


// ============================================
// CONTACT FORM
// ============================================
(function () {
  const form = document.getElementById('contactForm');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    showToast('✦ Message sent! We will contact you soon.');
    form.reset();
  });
})();


// ============================================
// BACK TO TOP
// ============================================
(function () {
  const btn = document.getElementById('backTop');
  window.addEventListener('scroll', () => {
    btn.classList.toggle('visible', window.scrollY > 400);
  }, { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();


// ============================================
// TOAST NOTIFICATION
// ============================================
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 3000);
}


// ============================================
// QUICK VIEW MODAL STYLES (injected)
// ============================================
(function () {
  const style = document.createElement('style');
  style.textContent = `
    .qv-modal {
      position: fixed; inset: 0;
      background: rgba(15,8,0,0.65);
      z-index: 9000;
      display: flex; align-items: center; justify-content: center;
      padding: 20px;
      opacity: 0;
      transition: opacity 0.35s ease;
      backdrop-filter: blur(5px);
    }
    .qv-modal.qv-open { opacity: 1; }
    .qv-inner {
      background: var(--white);
      border-radius: var(--radius-lg);
      max-width: 760px; width: 100%;
      display: grid;
      grid-template-columns: 1fr 1fr;
      overflow: hidden;
      position: relative;
      transform: translateY(30px);
      transition: transform 0.35s ease;
      max-height: 90vh;
      overflow-y: auto;
    }
    .qv-modal.qv-open .qv-inner { transform: translateY(0); }
    .qv-img {
      background:
        radial-gradient(ellipse at 40% 60%, #C9A84C44, transparent 65%),
        linear-gradient(155deg, #2C1E00, #6E4E18, #4A3210);
      min-height: 360px;
      display: grid; place-items: center;
      font-size: 6rem;
      color: rgba(201,168,76,0.3);
    }
    .qv-img::after { content: '♛'; }
    .qv-info { padding: 40px 30px; }
    .qv-close {
      position: absolute; top: 14px; right: 14px;
      width: 34px; height: 34px;
      border-radius: 50%;
      background: var(--cream);
      border: 1px solid #ddd;
      color: var(--text);
      font-size: .85rem;
      display: grid; place-items: center;
      cursor: pointer; z-index: 1;
      transition: all 0.25s;
    }
    .qv-close:hover { background: var(--gold); }
    @media (max-width: 600px) {
      .qv-inner { grid-template-columns: 1fr; }
      .qv-img { min-height: 200px; }
      .qv-info { padding: 24px 20px; }
    }
  `;
  document.head.appendChild(style);
})();


// ============================================
// SMOOTH ANCHOR SCROLL (offset for fixed header)
// ============================================
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const headerH = document.getElementById('header').offsetHeight;
    const top = target.getBoundingClientRect().top + window.scrollY - headerH;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});
