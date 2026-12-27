/**
 * data-eu.js — InviteBro European catalogue
 * ─────────────────────────────────────────
 * Single source for explore.html and merchant.html.
 * Only real data goes here: no invented codes, users, votes or statistics.
 * Counts shown on the pages are computed from the code lists below.
 * When a real backend is added, replace these objects with API fetch calls.
 */

/* ══════════════════════════════════════════════
   MERCHANTS  (catalogue: brands where members can share codes)
══════════════════════════════════════════════ */
const EU_MERCHANTS = [
  { id:'itabus', name:'Itabus', emoji:'🚌', cat:'travel', featured:true, website:'itabus.com',
    desc:"Italian intercity bus operator. Coach travel between Italy's main cities, booked online." },
  { id:'zalando', name:'Zalando', emoji:'🛒', cat:'fashion', website:'zalando.com',
    desc:'Online fashion platform. Clothing, shoes and accessories.' },
  { id:'deliveroo', name:'Deliveroo', emoji:'🍕', cat:'food', website:'deliveroo.com',
    desc:'Food delivery from local restaurants and chains.' },
  { id:'uber', name:'Uber', emoji:'🚗', cat:'mobility', website:'uber.com',
    desc:'Rides, food delivery and parcels in one app.' },
  { id:'revolut', name:'Revolut', emoji:'💳', cat:'fintech', website:'revolut.com',
    desc:'Spending account with multi-currency support and instant transfers.' },
  { id:'booking', name:'Booking.com', emoji:'🏨', cat:'travel', website:'booking.com',
    desc:'Hotels, apartments and villas worldwide.' },
  { id:'dazn', name:'DAZN', emoji:'🎬', cat:'streaming', website:'dazn.com',
    desc:'Live and on-demand sports streaming.' },
  { id:'satispay', name:'Satispay', emoji:'💰', cat:'fintech', website:'satispay.com',
    desc:'Italian mobile payment app. Pay in stores and send money to friends.' },
  { id:'steam', name:'Steam', emoji:'🎮', cat:'gaming', website:'store.steampowered.com',
    desc:'PC gaming platform. Buy and play games.' },
  { id:'apple', name:'Apple', emoji:'🍎', cat:'tech', website:'apple.com',
    desc:'iPhone, Mac, iPad, Apple Watch and services.' },
  { id:'trenitalia', name:'Trenitalia', emoji:'🚄', cat:'travel', website:'trenitalia.com',
    desc:"Italy's national rail operator. High-speed and regional trains." },
  { id:'justeat', name:'Just Eat', emoji:'🍔', cat:'food', website:'justeat.it',
    desc:'Food delivery from local restaurants.' },
  { id:'enel', name:'Enel', emoji:'⚡', cat:'energy', website:'enel.it',
    desc:'Italian electricity and gas provider.' },
  { id:'airbnb', name:'Airbnb', emoji:'🏡', cat:'travel', website:'airbnb.com',
    desc:'Stays and experiences worldwide. Host your space too.' },
  { id:'duolingo', name:'Duolingo', emoji:'🎓', cat:'tech', website:'duolingo.com',
    desc:'Language learning app with short lessons.' },
  { id:'spotify', name:'Spotify', emoji:'🎵', cat:'streaming', website:'spotify.com',
    desc:'Music, podcasts and audiobooks in one app.' },
];

/* ══════════════════════════════════════════════
   PROMO CODES  (by merchant id)
   Fields: code, disc, desc, expires
══════════════════════════════════════════════ */
const EU_PROMO_CODES = {
  itabus: [
    { code:'PRENOTA15', disc:'−15%',
      desc:'15% discount on Itabus trips. Enter it at checkout on itabus.com.',
      expires:'No expiry' },
  ],
};

/* ══════════════════════════════════════════════
   INVITE CODES  (by merchant id)
   Fields: id, user, av, date, code, link, bonus, alsoBonus, votes:{ok,bad}
══════════════════════════════════════════════ */
const EU_INVITE_CODES = {};

/* Real counts, computed from the lists above */
function euCounts(id){
  const promos  = (EU_PROMO_CODES[id]  || []).length;
  const invites = (EU_INVITE_CODES[id] || []).length;
  return { promos, invites, total: promos + invites };
}
