import type { StopCategory, TransportMode } from '../types/trip';

export type Language = 'en' | 'zh-TW';

export interface Translations {
  appName: string;
  noTripsYet: string;
  stays: string;
  newTrip: string;
  editTripDetails: string;
  offline: string;
  appearance: string;
  light: string;
  dark: string;
  language: string;
  temperature: string;
  distance: string;
  exportTripJson: string;
  importTripJson: string;
  loadSampleTrip: string;
  planNextJourney: string;
  emptySubtitle: string;
  createFirstTrip: string;
  loadSampleBtn: string;
  dayLabel: (n: number) => string;
  addStop: string;
  loadingWeather: string;
  forecast: string;
  typicalAvg: string;
  departingStay: string;
  tonightsStay: string;
  manage: string;
  setStayPrompt: string;
  noStopsTitle: (dayNum: number) => string;
  noStopsSubtitle: string;
  addFirstStop: string;
  flexibleTime: string;
  selectedDay: string;
  allDays: string;
  travelSummary: (dist: string, dur: string) => string;
  fitRoute: string;
  scheduleTab: string;
  mapTab: string;
  est: string;
  arrivesLate: (mins: number) => string;
  googleMaps: string;
  appleMaps: string;
  customMinPlaceholder: string;
  transitNotePlaceholder: string;
  cancel: string;
  save: string;
  // Modals
  editStopTitle: string;
  addStopTitle: string;
  searchPlace: string;
  searchPlacePlaceholder: string;
  pinned: string;
  dayField: string;
  startTimeOptional: string;
  durationMin: string;
  category: string;
  notesOptional: string;
  stopNotesPlaceholder: string;
  saveChanges: string;
  addToSchedule: string;
  staysTitle: string;
  staysHelp: string;
  addAnotherStay: string;
  newStay: string;
  hotelSearch: string;
  hotelSearchPlaceholder: string;
  checkIn: string;
  checkOut: string;
  stayNotesPlaceholder: string;
  saveStay: string;
  editTripTitle: string;
  newTripTitle: string;
  tripName: string;
  tripNamePlaceholder: string;
  startDate: string;
  endDate: string;
  tripNotesPlaceholder: string;
  deleteTrip: string;
  saveTrip: string;
  createTrip: string;
  // Errors & Toasts
  errEnterPlace: string;
  errPickPlace: string;
  errEnterHotel: string;
  errCheckoutAfterCheckin: string;
  errTripTitle: string;
  errEndDateAfterStart: string;
  toastTripUpdated: string;
  toastTripCreated: string;
  toastTripDeleted: string;
  toastStayAdded: (name: string) => string;
  toastStayRemoved: string;
  toastStopUpdated: string;
  toastStopAdded: (title: string) => string;
  toastStopRemoved: string;
  toastRouteSaved: string;
  toastExported: string;
  toastExportFailed: string;
  toastImported: string;
  toastImportFailed: string;
  toastSampleLoaded: string;
  // Categories, modes, weather, routing reasons
  categories: Record<StopCategory, string>;
  modes: Record<TransportMode, string>;
  weather: Record<
    'clear' | 'partlyCloudy' | 'overcast' | 'foggy' | 'drizzle' | 'rain' | 'snow' | 'storm' | 'mixed',
    string
  >;
  routeAdvice: {
    walk: string;
    urbanTransit: string;
    intercityRail: string;
    flight: string;
  };
  stayPopupLabel: string;
  // Trips Home & Enhanced Trip Modal
  myTrips: string;
  allTrips: string;
  openTrip: string;
  daysCount: (n: number) => string;
  stopsCount: (n: number) => string;
  tripCover: string;
  uploadCover: string;
  removeCover: string;
  membersLabel: string;
  membersPlaceholder: string;
  membersHint: string;
  confirmDeleteTrip: (title: string) => string;
  swipeToDelete: string;
  swipeDaysHint: string;
  // Tutorial
  tutorialBtn: string;
  tutorialSkip: string;
  tutorialNext: string;
  tutorialBack: string;
  tutorialGetStarted: string;
  tutorialSteps: Array<{ title: string; body: string; tip: string }>;
  // Navigation Drawer, Undo, Add Day, Checklist
  menu: string;
  home: string;
  yourTrips: string;
  settings: string;
  undo: string;
  toastStopRestored: string;
  addDay: string;
  toastDayAdded: (n: number) => string;
  checklistTitle: string;
  checklistSubtitle: string;
  checklistEmpty: string;
  checklistPlaceholder: string;
  checklistNotePlaceholder: string;
  checklistAddBtn: string;
  checklistReady: (done: number, total: number) => string;
  checklistCategories: Record<'boarding' | 'stay' | 'ticket' | 'packing' | 'other', string>;
  checklistAll: string;
  // Day context menu & delete confirmation
  deleteDay: string;
  deleteDayConfirmTitle: (n: number) => string;
  deleteDayConfirmBody: (stopsCount: number) => string;
  toastDayDeleted: (n: number) => string;
  toastDayReordered: string;
  // Want-to-Try Restaurants
  foodWishlist: string;
  foodMapToggle: string;
  foodHelp: string;
  addRestaurant: string;
  searchRestaurant: string;
  searchRestaurantPlaceholder: string;
  fetchingDetails: string;
  foodEmojiLabel: string;
  restaurantNotePlaceholder: string;
  saveRestaurant: string;
  tried: string;
  wantToTry: string;
  openInGoogleMaps: string;
  addToDaySchedule: (dayNum: number) => string;
  showOnMap: string;
  toastRestaurantAdded: (name: string) => string;
  toastRestaurantRemoved: string;
  toastRestaurantToDay: (name: string, dayNum: number) => string;
  favorites: string;
  favorite: string;
  unfavorite: string;
  noFavoriteFood: string;
  checklistUrlPlaceholder: string;
  checklistAddImage: string;
  checklistOpenLink: string;
  toastChecklistRemoved: string;
  toastChecklistRestored: string;
  toastChecklistUpdated: string;
  stopNameOptional: string;
  stopNamePlaceholder: string;
  durationFlexibleHint: string;
  signInGoogle: string;
  signOut: string;
  guestMode: string;
  editProfile: string;
  profilePhoto: string;
  uploadPhoto: string;
  usernameLabel: string;
  dragImageHint: string;
  zoomLabel: string;
  resetPosition: string;
  shareTripTitle: string;
  signInToShareHint: string;
  localTripShareHint: string;
  uploadToCloud: string;
  inviteLinkLabel: string;
  inviteCodeLabel: string;
  generateInviteLink: string;
  copyLink: string;
  copyCode: string;
  copied: string;
  regenerateCode: string;
  revokeLink: string;
  tripMembersTitle: string;
  roleOwner: string;
  roleEditor: string;
  roleViewer: string;
  youLabel: string;
  removeMember: string;
  leaveTrip: string;
  joinTripTitle: string;
  joinTripHint: string;
  signInToJoinHint: string;
  joinTripBtn: string;
  invalidInviteCode: string;
  cloudSyncedBadge: string;
  localOnlyBadge: string;
  sharedReminder: string;
  personalReminder: string;
  addedByLabel: (name: string) => string;
  likedByLabel: (count: number) => string;
  toastProfileSaved: string;
  toastTripUploaded: string;
  toastJoinedTrip: (title: string) => string;
  toastSignedIn: (name: string) => string;
  toastSignedOut: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    appName: 'Wayfarer',
    noTripsYet: 'No trips yet',
    stays: 'Stays',
    newTrip: 'New Trip',
    editTripDetails: 'Edit trip details',
    offline: 'Offline',
    appearance: 'Appearance',
    light: 'Light',
    dark: 'Dark',
    language: 'Language',
    temperature: 'Temperature',
    distance: 'Distance',
    exportTripJson: 'Export Trip JSON',
    importTripJson: 'Import Trip JSON',
    loadSampleTrip: 'Load Sample Japan Trip',
    planNextJourney: 'Plan your next journey',
    emptySubtitle:
      'Organize multi-city schedules day by day with weather forecasts, stays, interactive maps, and route advice — all offline-first.',
    createFirstTrip: 'Create Your First Trip',
    loadSampleBtn: 'Load Tokyo → Kyoto Sample',
    dayLabel: (n) => `Day ${n}`,
    addStop: 'Add Stop',
    loadingWeather: 'Loading weather…',
    forecast: 'Forecast',
    typicalAvg: 'Typical avg',
    departingStay: 'Departing Stay',
    tonightsStay: "Tonight's Stay",
    manage: 'Manage',
    setStayPrompt: 'Set a hotel/stay for this night to anchor your route',
    noStopsTitle: (n) => `No stops planned for Day ${n}`,
    noStopsSubtitle:
      'Add landmarks, restaurants, or transit hubs to see your route, travel times, and hourly weather.',
    addFirstStop: 'Add First Stop',
    flexibleTime: 'Flexible time',
    selectedDay: 'Selected Day',
    allDays: 'All Days',
    travelSummary: (dist, dur) => `${dist} · ${dur} travel`,
    fitRoute: 'Fit route in view',
    scheduleTab: 'Schedule',
    mapTab: 'Map',
    est: 'est.',
    arrivesLate: (m) => `Arrives ~${m}m late`,
    googleMaps: 'Google',
    appleMaps: 'Apple',
    customMinPlaceholder: 'Custom min',
    transitNotePlaceholder: 'Transit note (e.g. Metro Line 2, Shinkansen)',
    cancel: 'Cancel',
    save: 'Save',
    editStopTitle: 'Edit Stop',
    addStopTitle: 'Add Stop',
    searchPlace: 'Search Place',
    searchPlacePlaceholder: 'Search a landmark, restaurant, hotel, or city…',
    pinned: 'Pinned',
    dayField: 'Day',
    startTimeOptional: 'Start Time (optional)',
    durationMin: 'Duration (min)',
    category: 'Category',
    notesOptional: 'Notes (optional)',
    stopNotesPlaceholder: 'Booking ref, indoor rain backup, tips…',
    saveChanges: 'Save Changes',
    addToSchedule: 'Add to Schedule',
    staysTitle: 'Stays & Accommodations',
    staysHelp:
      "Assign stays to night ranges across cities or countries. Each day's route anchors to your stay and automatically fetches weather for that city.",
    addAnotherStay: 'Add Another Stay',
    newStay: 'New Stay',
    hotelSearch: 'Hotel / Accommodation Search',
    hotelSearchPlaceholder: 'Search hotel, neighborhood, or address…',
    checkIn: 'Check-in',
    checkOut: 'Check-out',
    stayNotesPlaceholder: 'Confirmation code, check-in time…',
    saveStay: 'Save Stay',
    editTripTitle: 'Edit Trip',
    newTripTitle: 'New Trip',
    tripName: 'Trip Name',
    tripNamePlaceholder: 'e.g., Autumn in Italy & Switzerland',
    startDate: 'Start Date',
    endDate: 'End Date',
    tripNotesPlaceholder: 'Flights, travel buddies, packing reminders…',
    deleteTrip: 'Delete Trip',
    saveTrip: 'Save Trip',
    createTrip: 'Create Trip',
    errEnterPlace: 'Please enter a place name.',
    errPickPlace: 'Please pick a location from the search dropdown so it appears on the map.',
    errEnterHotel: 'Enter a hotel, Airbnb, or city name.',
    errCheckoutAfterCheckin: 'Check-out date must be on or after check-in date.',
    errTripTitle: 'Please give your trip a title.',
    errEndDateAfterStart: 'End date must be on or after start date.',
    toastTripUpdated: 'Trip updated',
    toastTripCreated: 'Trip created',
    toastTripDeleted: 'Trip deleted',
    toastStayAdded: (name) => `Added stay: ${name}`,
    toastStayRemoved: 'Stay removed',
    toastStopUpdated: 'Stop updated',
    toastStopAdded: (title) => `Added ${title}`,
    toastStopRemoved: 'Stop removed',
    toastRouteSaved: 'Route preference saved',
    toastExported: 'Trip exported as JSON',
    toastExportFailed: 'Could not export trip',
    toastImported: 'Trip imported successfully',
    toastImportFailed: 'Invalid trip JSON file',
    toastSampleLoaded: 'Loaded Tokyo → Kyoto sample trip',
    categories: {
      sight: 'Sightseeing',
      food: 'Food & Drink',
      activity: 'Activity',
      transit: 'Transit Hub',
      shopping: 'Shopping',
      other: 'Other',
    },
    modes: {
      walk: 'Walk',
      transit: 'Transit',
      drive: 'Drive',
      flight: 'Flight',
    },
    weather: {
      clear: 'Clear',
      partlyCloudy: 'Partly cloudy',
      overcast: 'Overcast',
      foggy: 'Foggy',
      drizzle: 'Drizzle',
      rain: 'Rain',
      snow: 'Snow',
      storm: 'Thunderstorm',
      mixed: 'Mixed',
    },
    routeAdvice: {
      walk: 'Short walkable hop — faster on foot than waiting for transit.',
      urbanTransit: 'Urban distance — subway, tram, or bus is usually most efficient.',
      intercityRail: 'Inter-city hop — consider regional/high-speed rail or driving.',
      flight: 'Long distance — flying or overnight express rail is recommended.',
    },
    stayPopupLabel: 'Stay',
    myTrips: 'My Trips',
    allTrips: 'All Trips',
    openTrip: 'Open Trip',
    daysCount: (n) => (n === 1 ? '1 day' : `${n} days`),
    stopsCount: (n) => (n === 1 ? '1 stop' : `${n} stops`),
    tripCover: 'Trip Cover Photo',
    uploadCover: 'Upload Photo',
    removeCover: 'Remove',
    membersLabel: 'Travelers / Members (optional)',
    membersPlaceholder: 'Add a name and press Enter…',
    membersHint: 'Record who is joining this trip (ready for multi-user sharing later).',
    confirmDeleteTrip: (title) => `Delete "${title}" and all its stops and stays?`,
    swipeToDelete: 'Delete',
    swipeDaysHint: 'Swipe left or right to switch days · Swipe a stop left to delete',
    tutorialBtn: 'Guide',
    tutorialSkip: 'Skip',
    tutorialNext: 'Next',
    tutorialBack: 'Back',
    tutorialGetStarted: 'Start Planning',
    tutorialSteps: [
      {
        title: 'Organize Multiple Trips',
        body: 'Create separate trips for different countries or dates with custom cover photos, notes, and traveler names. Tap any trip card to open its schedule and map.',
        tip: 'Everything saves locally on your device and works offline.',
      },
      {
        title: 'Day-by-Day Schedule & Weather',
        body: 'Add hotels/stays for each city and plan stops with optional times. Wayfarer shows live forecasts (within 16 days) or typical historical averages for far-future dates.',
        tip: 'Check hourly weather pills on each stop to plan indoor vs. outdoor activities.',
      },
      {
        title: 'GPS Routes & Transport Advice',
        body: 'Every leg between stops gets its own colored GPS line with numbered direction arrows (1 → 2 → 3), estimated travel times, overlap warnings, and one-tap Google/Apple Maps links.',
        tip: 'Tap the bottom-left route legend on the map to zoom to any leg.',
      },
      {
        title: 'Handy Swipe Gestures',
        body: 'Swipe left or right on the schedule to jump between days smoothly. Swipe any stop card to the left to quickly delete it, or drag its handle to reorder.',
        tip: 'You can reopen this guide anytime from the menu drawer.',
      },
    ],
    menu: 'Menu',
    home: 'Home · All Trips',
    yourTrips: 'Your Trips',
    settings: 'Settings',
    undo: 'Undo',
    toastStopRestored: 'Stop restored',
    addDay: 'Add Day',
    toastDayAdded: (n) => `Added Day ${n}`,
    checklistTitle: 'Trip Checklist & Reminders',
    checklistSubtitle: 'Track boarding passes, hotel confirmations, activity tickets, and packing reminders.',
    checklistEmpty: 'No reminders yet — add your boarding pass, hotel booking, or activity tickets below!',
    checklistPlaceholder: 'e.g., Tokyo flight boarding pass, teamLab QR ticket…',
    checklistNotePlaceholder: 'Optional note (flight #, booking ref, seat…)',
    checklistAddBtn: 'Add Item',
    checklistReady: (done, total) => `${done} / ${total} ready`,
    checklistCategories: {
      boarding: 'Boarding Pass',
      stay: 'Accommodation',
      ticket: 'Activity Ticket',
      packing: 'Packing',
      other: 'Reminder',
    },
    checklistAll: 'All',
    deleteDay: 'Delete Day',
    deleteDayConfirmTitle: (n) => `Delete Day ${n}?`,
    deleteDayConfirmBody: (stopsCount) =>
      stopsCount > 0
        ? `This will remove Day's ${stopsCount} ${stopsCount === 1 ? 'stop' : 'stops'} and shift following days earlier by 1 day.`
        : 'This empty day will be removed and following days will shift earlier by 1 day.',
    toastDayDeleted: (n) => `Deleted Day ${n}`,
    toastDayReordered: 'Days reordered',
    foodWishlist: 'Want-to-Try Food',
    foodMapToggle: 'Food Pins',
    foodHelp:
      'Save restaurants you want to try. Their emoji pins appear on the map with auto-fetched details and a Google Maps link for quick photos & reviews.',
    addRestaurant: 'Add Restaurant',
    searchRestaurant: 'Search Restaurant / Cafe',
    searchRestaurantPlaceholder: 'e.g., Ichiran Ramen, Blue Bottle Coffee…',
    fetchingDetails: 'Fetching cuisine & opening hours…',
    foodEmojiLabel: 'Pin Emoji',
    restaurantNotePlaceholder: 'Must-try dish or tip (optional)…',
    saveRestaurant: 'Save Food Pin',
    tried: 'Tried',
    wantToTry: 'Want to try',
    openInGoogleMaps: 'Open in Google Maps',
    addToDaySchedule: (n) => `+ Add to Day ${n}`,
    showOnMap: 'Show on map',
    toastRestaurantAdded: (name) => `Saved food pin: ${name}`,
    toastRestaurantRemoved: 'Restaurant removed',
    toastRestaurantToDay: (name, n) => `Added ${name} to Day ${n}`,
    favorites: 'Favorites',
    favorite: 'Add to favorites',
    unfavorite: 'Remove from favorites',
    noFavoriteFood: 'No favorite restaurants yet — tap the ♥ icon on any spot to favorite it!',
    checklistUrlPlaceholder: 'Optional link (booking URL, ticket page…)',
    checklistAddImage: 'Add Photo / QR',
    checklistOpenLink: 'Open Link',
    toastChecklistRemoved: 'Reminder deleted',
    toastChecklistRestored: 'Reminder restored',
    toastChecklistUpdated: 'Reminder updated',
    stopNameOptional: 'Schedule Name (optional)',
    stopNamePlaceholder: 'Leave blank to use destination name…',
    durationFlexibleHint: 'Leave blank to show as flexible time',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign Out',
    guestMode: 'Guest (Local Mode)',
    editProfile: 'Account & Profile',
    profilePhoto: 'Profile Photo',
    uploadPhoto: 'Upload Photo',
    usernameLabel: 'Username',
    dragImageHint: 'Drag to reposition',
    zoomLabel: 'Zoom',
    resetPosition: 'Reset',
    shareTripTitle: 'Share Trip & Members',
    signInToShareHint:
      'Sign in with Google to sync this trip to the cloud and invite friends to view or edit together in real time.',
    localTripShareHint:
      'This trip is currently saved only on this device. Upload it to the cloud to invite friends and sync across devices.',
    uploadToCloud: 'Upload to Cloud',
    inviteLinkLabel: 'Invite Link Access',
    inviteCodeLabel: '6-Digit Invite Code',
    generateInviteLink: 'Create Invite Link & Code',
    copyLink: 'Copy Link',
    copyCode: 'Copy',
    copied: 'Copied!',
    regenerateCode: 'New code',
    revokeLink: 'Disable link',
    tripMembersTitle: 'Trip Members',
    roleOwner: 'Owner',
    roleEditor: 'Editor',
    roleViewer: 'Viewer',
    youLabel: 'You',
    removeMember: 'Remove member',
    leaveTrip: 'Leave Trip',
    joinTripTitle: 'Join a Shared Trip',
    joinTripHint: 'Enter the 6-digit invite code shared by your friend.',
    signInToJoinHint: 'Sign in with Google to join this shared trip.',
    joinTripBtn: 'Join Trip',
    invalidInviteCode: 'Invalid or expired invite code.',
    cloudSyncedBadge: 'Cloud',
    localOnlyBadge: 'Local',
    sharedReminder: 'Shared',
    personalReminder: 'Personal',
    addedByLabel: (name) => `Added by ${name}`,
    likedByLabel: (n) => `${n}`,
    toastProfileSaved: 'Profile updated',
    toastTripUploaded: 'Trip synced to cloud!',
    toastJoinedTrip: (title) => `Joined "${title}"!`,
    toastSignedIn: (name) => `Signed in as ${name}`,
    toastSignedOut: 'Signed out (switched to Local mode)',
  },
  'zh-TW': {
    appName: 'Wayfarer 旅途',
    noTripsYet: '尚未建立行程',
    stays: '住宿',
    newTrip: '新增行程',
    editTripDetails: '編輯行程資料',
    offline: '離線模式',
    appearance: '外觀主題',
    light: '淺色',
    dark: '深色',
    language: '語言',
    temperature: '溫度單位',
    distance: '距離單位',
    exportTripJson: '匯出行程 JSON',
    importTripJson: '匯入行程 JSON',
    loadSampleTrip: '載入日本範例行程',
    planNextJourney: '開始規劃你的下一趟旅程',
    emptySubtitle:
      '按日期安排跨城市行程，整合即時與歷史天氣、住宿地點、互動地圖與交通路線建議，完全支援離線瀏覽。',
    createFirstTrip: '建立第一個行程',
    loadSampleBtn: '載入東京 → 京都範例',
    dayLabel: (n) => `第 ${n} 天`,
    addStop: '新增景點',
    loadingWeather: '載入天氣中…',
    forecast: '天氣預報',
    typicalAvg: '歷年平均',
    departingStay: '出發住宿',
    tonightsStay: '今晚住宿',
    manage: '管理',
    setStayPrompt: '設定今晚的飯店或住宿，讓地圖路線自動銜接',
    noStopsTitle: (n) => `第 ${n} 天尚未安排景點`,
    noStopsSubtitle:
      '新增景點、餐廳或車站，即可查看地圖路線、預估交通時間與逐時天氣。',
    addFirstStop: '新增第一個景點',
    flexibleTime: '彈性時間',
    selectedDay: '當日路線',
    allDays: '全部天數',
    travelSummary: (dist, dur) => `總移動 ${dist} · 約 ${dur}`,
    fitRoute: '縮放至全部路線',
    scheduleTab: '行程表',
    mapTab: '地圖',
    est: '預估',
    arrivesLate: (m) => `預計遲到約 ${m} 分鐘`,
    googleMaps: 'Google 地圖',
    appleMaps: 'Apple 地圖',
    customMinPlaceholder: '自訂分鐘',
    transitNotePlaceholder: '交通備註（例：地鐵 2 號線、新幹線）',
    cancel: '取消',
    save: '儲存',
    editStopTitle: '編輯景點',
    addStopTitle: '新增景點',
    searchPlace: '搜尋地點',
    searchPlacePlaceholder: '搜尋景點、餐廳、飯店或城市…',
    pinned: '已定位',
    dayField: '日期',
    startTimeOptional: '開始時間（選填）',
    durationMin: '停留（分鐘）',
    category: '分類',
    notesOptional: '備註（選填）',
    stopNotesPlaceholder: '訂位編號、雨天備案、必吃推薦…',
    saveChanges: '儲存變更',
    addToSchedule: '加入行程',
    staysTitle: '住宿管理',
    staysHelp:
      '為不同城市或國家的夜晚設定住宿地點，每天的路線會自動從住宿出發與返回，並抓取當地天氣。',
    addAnotherStay: '新增另一間住宿',
    newStay: '新增住宿',
    hotelSearch: '搜尋飯店 / 民宿',
    hotelSearchPlaceholder: '輸入飯店名稱、區域或地址…',
    checkIn: '入住日期',
    checkOut: '退房日期',
    stayNotesPlaceholder: '訂房代號、入住時間備註…',
    saveStay: '儲存住宿',
    editTripTitle: '編輯行程',
    newTripTitle: '新增行程',
    tripName: '行程名稱',
    tripNamePlaceholder: '例：東京京都五日自由行',
    startDate: '出發日期',
    endDate: '結束日期',
    tripNotesPlaceholder: '航班資訊、旅伴、行李提醒…',
    deleteTrip: '刪除行程',
    saveTrip: '儲存行程',
    createTrip: '建立行程',
    errEnterPlace: '請輸入地點名稱。',
    errPickPlace: '請從搜尋下拉選單選擇一個地點，以便顯示在地圖上。',
    errEnterHotel: '請輸入飯店、民宿或城市名稱。',
    errCheckoutAfterCheckin: '退房日期不可早於入住日期。',
    errTripTitle: '請為行程取個名稱。',
    errEndDateAfterStart: '結束日期不可早於出發日期。',
    toastTripUpdated: '已更新行程',
    toastTripCreated: '已建立新行程',
    toastTripDeleted: '已刪除行程',
    toastStayAdded: (name) => `已新增住宿：${name}`,
    toastStayRemoved: '已移除住宿',
    toastStopUpdated: '已更新景點',
    toastStopAdded: (title) => `已加入：${title}`,
    toastStopRemoved: '已移除景點',
    toastRouteSaved: '已儲存交通設定',
    toastExported: '已匯出行程 JSON',
    toastExportFailed: '匯出失敗',
    toastImported: '已成功匯入行程',
    toastImportFailed: '無效的行程 JSON 檔案',
    toastSampleLoaded: '已載入東京 → 京都範例行程',
    categories: {
      sight: '景點觀光',
      food: '美食餐廳',
      activity: '體驗活動',
      transit: '交通樞紐',
      shopping: '購物逛街',
      other: '其他',
    },
    modes: {
      walk: '步行',
      transit: '大眾運輸',
      drive: '開車 / 計程車',
      flight: '搭機',
    },
    weather: {
      clear: '晴朗',
      partlyCloudy: '多雲時晴',
      overcast: '陰天',
      foggy: '有霧',
      drizzle: '毛毛雨',
      rain: '下雨',
      snow: '下雪',
      storm: '雷陣雨',
      mixed: '多變',
    },
    routeAdvice: {
      walk: '距離很近，直接步行比等車更快更方便。',
      urbanTransit: '市區移動距離，建議搭乘地鐵、電車或公車最有效率。',
      intercityRail: '跨城市移動，建議搭乘高鐵／新幹線、城際鐵路或租車。',
      flight: '長途距離，建議搭飛機或夜間特快列車。',
    },
    stayPopupLabel: '住宿',
    myTrips: '我的行程',
    allTrips: '全部行程',
    openTrip: '進入行程',
    daysCount: (n) => `${n} 天`,
    stopsCount: (n) => `${n} 個景點`,
    tripCover: '行程封面照片',
    uploadCover: '上傳照片',
    removeCover: '移除',
    membersLabel: '同行旅伴 / 成員（選填）',
    membersPlaceholder: '輸入名字後按 Enter 加入…',
    membersHint: '記錄一起出遊的夥伴（之後支援多人協作時可直接銜接）。',
    confirmDeleteTrip: (title) => `確定要刪除「${title}」以及所有景點與住宿資料嗎？`,
    swipeToDelete: '刪除',
    swipeDaysHint: '左右滑動切換天數 · 向左滑動景點卡片可刪除',
    tutorialBtn: '使用教學',
    tutorialSkip: '略過',
    tutorialNext: '下一步',
    tutorialBack: '上一步',
    tutorialGetStarted: '開始規劃旅程',
    tutorialSteps: [
      {
        title: '輕鬆管理多個行程',
        body: '可為不同國家或日期建立多個獨立行程，設定封面照片、備註與同行旅伴。點擊任一行程卡片即可進入每日排程與地圖。',
        tip: '所有資料皆保存在本機裝置，無網路也能離線瀏覽。',
      },
      {
        title: '每日排程與即時／歷史天氣',
        body: '設定各城市的住宿地點並安排每日景點。16 天內自動顯示即時預報，更遠的日期則顯示歷年同期平均天氣供參考。',
        tip: '每個景點卡片都會顯示該時段的逐時天氣，方便安排室內或戶外活動。',
      },
      {
        title: 'GPS 路線編號與交通建議',
        body: '每一段移動都有獨立色彩的實線 GPS 路徑與方向編號（1 → 2 → 3），顯示預估時間、行程衝突提醒，並可一鍵開啟 Google／Apple 地圖導航。',
        tip: '點擊地圖左下角的路線編號清單，可快速縮放到對應路段。',
      },
      {
        title: '流暢的手勢操作',
        body: '在行程表上左右滑動即可流暢切換前一天／後一天；向左滑動任一景點卡片即可快速刪除，拖曳左側把手可重新排序。',
        tip: '隨時可以從左側選單抽屜再次查看此教學。',
      },
    ],
    menu: '選單',
    home: '首頁 · 全部行程',
    yourTrips: '我的行程清單',
    settings: '設定',
    undo: '復原',
    toastStopRestored: '已復原景點',
    addDay: '新增天數',
    toastDayAdded: (n) => `已新增第 ${n} 天`,
    checklistTitle: '行前提醒與票券清單',
    checklistSubtitle: '記錄登機證、住宿憑證、活動門票、必帶物品與各種出發前提醒。',
    checklistEmpty: '還沒有任何提醒項目，快在下方新增登機證、飯店確認信或活動門票吧！',
    checklistPlaceholder: '例：東京來回登機證、teamLab QR 門票…',
    checklistNotePlaceholder: '備註（選填：航班編號、訂位代號、座位…）',
    checklistAddBtn: '新增項目',
    checklistReady: (done, total) => `已完成 ${done} / ${total}`,
    checklistCategories: {
      boarding: '登機證',
      stay: '住宿憑證',
      ticket: '活動門票',
      packing: '行李物品',
      other: '其他提醒',
    },
    checklistAll: '全部',
    deleteDay: '刪除此天',
    deleteDayConfirmTitle: (n) => `確定刪除第 ${n} 天？`,
    deleteDayConfirmBody: (stopsCount) =>
      stopsCount > 0
        ? `這將移除該天的 ${stopsCount} 個景點，並將後續天數往前遞補 1 天。`
        : '將移除此空白天數，並將後續天數往前遞補 1 天。',
    toastDayDeleted: (n) => `已刪除第 ${n} 天`,
    toastDayReordered: '已調整天數順序',
    foodWishlist: '口袋美食名單',
    foodMapToggle: '美食圖釘',
    foodHelp:
      '收藏想吃的餐廳或咖啡廳！地圖上會顯示自訂食物表情符號圖釘，點開氣泡即可看到自動抓取的資訊與 Google 地圖連結。',
    addRestaurant: '新增口袋餐廳',
    searchRestaurant: '搜尋餐廳 / 咖啡廳',
    searchRestaurantPlaceholder: '例：一蘭拉麵、藍瓶咖啡…',
    fetchingDetails: '正在自動抓取料理類型與營業時間…',
    foodEmojiLabel: '圖釘表情符號',
    restaurantNotePlaceholder: '必點菜色或小筆記（選填）…',
    saveRestaurant: '儲存美食圖釘',
    tried: '已吃過',
    wantToTry: '想去吃',
    openInGoogleMaps: '在 Google 地圖查看',
    addToDaySchedule: (n) => `+ 加入第 ${n} 天行程`,
    showOnMap: '在地圖上查看',
    toastRestaurantAdded: (name) => `已收藏美食圖釘：${name}`,
    toastRestaurantRemoved: '已移除口袋餐廳',
    toastRestaurantToDay: (name, n) => `已將 ${name} 加入第 ${n} 天行程`,
    favorites: '最愛',
    favorite: '加入最愛',
    unfavorite: '取消最愛',
    noFavoriteFood: '尚未加入最愛餐廳 — 點擊任一餐廳旁的 ♥ 即可加入最愛！',
    checklistUrlPlaceholder: '選填連結（訂票網址、確認頁面…）',
    checklistAddImage: '附加圖片 / QR',
    checklistOpenLink: '開啟連結',
    toastChecklistRemoved: '已刪除提醒',
    toastChecklistRestored: '已復原提醒',
    toastChecklistUpdated: '已更新提醒',
    stopNameOptional: '行程名稱（選填）',
    stopNamePlaceholder: '留空將直接顯示地點名稱…',
    durationFlexibleHint: '未填寫將顯示為彈性時間',
    signInGoogle: '使用 Google 登入',
    signOut: '登出帳號',
    guestMode: '訪客（本機模式）',
    editProfile: '個人檔案與帳號',
    profilePhoto: '個人頭像',
    uploadPhoto: '上傳照片',
    usernameLabel: '使用者名稱',
    dragImageHint: '拖曳調整顯示位置',
    zoomLabel: '縮放',
    resetPosition: '重設',
    shareTripTitle: '分享行程與成員',
    signInToShareHint:
      '登入 Google 帳號即可將行程同步至雲端，並邀請朋友一起即時編輯或檢視行程。',
    localTripShareHint:
      '此行程目前僅儲存在本機裝置。上傳至雲端後即可產生邀請連結並跨裝置同步。',
    uploadToCloud: '上傳至雲端',
    inviteLinkLabel: '邀請連結權限',
    inviteCodeLabel: '6 位數邀請碼',
    generateInviteLink: '建立邀請連結與代碼',
    copyLink: '複製連結',
    copyCode: '複製',
    copied: '已複製！',
    regenerateCode: '換新代碼',
    revokeLink: '停用連結',
    tripMembersTitle: '行程成員',
    roleOwner: '擁有者',
    roleEditor: '可編輯',
    roleViewer: '僅檢視',
    youLabel: '你',
    removeMember: '移除成員',
    leaveTrip: '退出行程',
    joinTripTitle: '加入共享行程',
    joinTripHint: '輸入朋友分享的 6 位數邀請碼。',
    signInToJoinHint: '請先登入 Google 帳號以加入此共享行程。',
    joinTripBtn: '加入行程',
    invalidInviteCode: '邀請碼無效或已停用。',
    cloudSyncedBadge: '雲端',
    localOnlyBadge: '本機',
    sharedReminder: '共享',
    personalReminder: '私人',
    addedByLabel: (name) => `由 ${name} 新增`,
    likedByLabel: (n) => `${n}`,
    toastProfileSaved: '個人檔案已更新',
    toastTripUploaded: '行程已同步至雲端！',
    toastJoinedTrip: (title) => `已加入「${title}」！`,
    toastSignedIn: (name) => `已登入：${name}`,
    toastSignedOut: '已登出（切換回本機模式）',
  },
};

export function getTranslations(lang: Language): Translations {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}
