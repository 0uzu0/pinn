/* js/weathericons.js */


var WX_CLOUD = 'M7 19h10a4 4 0 0 0 .6-7.96A5.6 5.6 0 0 0 6.8 12.2 3.4 3.4 0 0 0 7 19z';
var WX_ICON_PATHS = {

sun: '<circle class="wi-a" cx="12" cy="12" r="4"/><path class="wi-a" d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4"/>',
moon: '<path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2z"/>',
part: '<circle class="wi-a" cx="7.6" cy="7.6" r="2.8"/><path class="wi-a" d="M7.6 2v1.2M2 7.6h1.2M3.6 3.6l.9.9M11.6 3.6l-.9.9M3.6 11.6l.9-.9"/><path d="M9 21h8a3.5 3.5 0 0 0 .5-6.96A4.8 4.8 0 0 0 8.7 15.2 2.9 2.9 0 0 0 9 21z"/>',
moonpart: '<path class="wi-a" d="M8.4 3a4.6 4.6 0 1 0 5.3 6.4 3.6 3.6 0 0 1-5.3-6.4z"/><path d="M9 21h8a3.5 3.5 0 0 0 .5-6.96A4.8 4.8 0 0 0 8.7 15.2 2.9 2.9 0 0 0 9 21z"/>',
cloud: '<path d="' + WX_CLOUD + '"/>',
fog: '<path d="M7 14h10a3.6 3.6 0 0 0 .4-7.17A5 5 0 0 0 7.9 7.6 3.1 3.1 0 0 0 7 14z"/><path d="M4 17.5h16M7 21h10"/>',
rain: '<path d="M7 15h10a4 4 0 0 0 .6-7.96A5.6 5.6 0 0 0 6.8 8.2 3.4 3.4 0 0 0 7 15z"/><path d="M8.5 18.2l-.9 2.3M12.5 18.2l-.9 2.3M16.5 18.2l-.9 2.3"/>',
snow: '<path d="M7 15h10a4 4 0 0 0 .6-7.96A5.6 5.6 0 0 0 6.8 8.2 3.4 3.4 0 0 0 7 15z"/><path d="M8.5 18.4v.01M12 20.2v.01M15.5 18.4v.01" stroke-width="2.6"/>',
storm: '<path d="M16.5 15.5A4 4 0 0 0 17.6 7.5 5.6 5.6 0 0 0 6.8 8.7 3.4 3.4 0 0 0 7 15.5"/><path class="wi-a" d="M12.8 11l-3 4.6h3.8l-2.4 4.6"/>',
thermo: '<path d="M10 14.2V5a2 2 0 1 1 4 0v9.2a4 4 0 1 1-4 0z"/><path class="wi-a" d="M12 9v7.5"/>',

drop: '<path d="M12 3.5s6 6.3 6 10.5a6 6 0 0 1-12 0c0-4.2 6-10.5 6-10.5z"/>',
wind: '<path d="M3 9h10.5a2.5 2.5 0 1 0-2.5-2.5M3 14h14.5a2.5 2.5 0 1 1-2.5 2.5M3 19h7"/>',
uv: '<path d="M2.5 9.5h19M4 9.5V12a3.5 3.5 0 0 0 7 0V9.5M13 9.5V12a3.5 3.5 0 0 0 7 0V9.5M11 11.2h2"/>',
sunrise: '<path d="M2.5 18h19M6.5 18a5.5 5.5 0 0 1 11 0M9 21.5h6"/><path class="wi-a" d="M12 7.5v-2.2M5.2 10.6l1.4 1.4M18.8 10.6L17.4 12M2.8 14.2h1.6M19.6 14.2h1.6"/>',
water: '<path d="M3 9.5c2.2-2 3.8-2 6 0s3.8 2 6 0 3.8-2 6 0M3 14.5c2.2-2 3.8-2 6 0s3.8 2 6 0 3.8-2 6 0M3 19.5c2.2-2 3.8-2 6 0s3.8 2 6 0 3.8-2 6 0"/>',

umbrella: '<path d="M3 12a9 9 0 0 1 18 0H3z"/><path d="M12 12v6.5a2 2 0 0 0 4 0"/><path d="M12 3v-0.5"/>',
flake: '<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.7L12 7l2.5-2.3M9.5 19.3L12 17l2.5 2.3"/>',
hat: '<path d="M5 16a7 7 0 0 1 14 0"/><path d="M4 16h16v3.4a1.1 1.1 0 0 1-1.1 1.1H5.1A1.1 1.1 0 0 1 4 19.4z"/><circle cx="12" cy="6.4" r="1.6"/>',
jacket: '<path d="M9 3.5L5 5.5 3 11l3 1.3V20.5h12V12.3L21 11l-2-5.5-4-2"/><path d="M9 3.5a3 3 0 0 0 6 0M12 7v13.5M9 14.5h.01M9.5 11h.01"/>',
shorts: '<path d="M6 4h12l1.4 15h-5.6L12 11.5 10.2 19H4.6L6 4z"/><path d="M6.2 7.5h11.6"/>',
sunscreen: '<rect x="7.5" y="8.5" width="9" height="12" rx="2"/><path d="M10 8.5v-4h4v4"/><circle class="wi-a" cx="12" cy="14.5" r="1.7"/>',
smile: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.2a4.2 4.2 0 0 0 7 0M9 9.8h.01M15 9.8h.01" stroke-width="2"/>',

pin: '<path d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.4"/>',
home: '<path d="M3.5 11L12 3.8 20.5 11M5.5 9.6V20h13V9.6M10 20v-5.5h4V20"/>',
shirt: '<path d="M8.5 4L3 7l2 4 2.6-1V20h8.8V10l2.6 1 2-4-5.5-3a3.5 3.5 0 0 1-7 0z"/>',
calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
chart: '<path d="M4 20.5h16M7 20.5v-6.5M12 20.5V6M17 20.5v-10"/>',
trend: '<path d="M3 12c2.4-3.4 4.6-3.4 6 0s3.6 3.4 6 0 3.6-3.4 6 0"/>',
far: '<path d="M3.4 13.3L15 6.6l2.1 3.6L5.5 16.9z"/><path d="M15.5 6.4l1.6-.9 3 5.2-1.6.9M9 15.2l-2.5 5.8M13 13l2.5 8"/>',
suitcase: '<rect x="3.5" y="7.5" width="17" height="12.5" rx="3"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 13h17"/>',
backpack: '<path d="M8 6V5a4 4 0 0 1 8 0v1M6 9a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v9.5a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9z"/><path d="M9 15h6v3.5H9z"/>',
hourglass: '<path d="M6.5 3.5h11M6.5 20.5h11M8 3.5v3.2a4 4 0 0 0 1.4 3L12 12l2.6-2.3a4 4 0 0 0 1.4-3V3.5M8 20.5v-3.2a4 4 0 0 1 1.4-3L12 12l2.6 2.3a4 4 0 0 1 1.4 3v3.2"/>',
};

function wxIconName(code, night) {
if (code === 0) return night ? 'moon' : 'sun';
if (code === 1 || code === 2) return night ? 'moonpart' : 'part';
if (code === 3) return 'cloud';
if (code === 45 || code === 48) return 'fog';
if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].indexOf(code) >= 0) return 'rain';
if ([71, 73, 75, 77, 85, 86].indexOf(code) >= 0) return 'snow';
if ([95, 96, 99].indexOf(code) >= 0) return 'storm';
return 'thermo';
}
function wxIcon(name, cls) {
var p = WX_ICON_PATHS[name];
if (!p) return '';
return '<svg class="wi' + (cls ? ' ' + cls : '') + '" data-i="' + name + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + p + '</svg>';
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('weathericons');

;
/* js/symbols.js */


Object.assign(WX_ICON_PATHS, {
alarm: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4.2l2.6 1.6M4.6 4.6L2.8 6.4M19.4 4.6l1.8 1.8"/>',
alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.3M12 16.3v.01" stroke-width="2"/>',
lanes: '<rect x="3.5" y="5" width="9" height="3.2" rx="1.6"/><rect x="7.5" y="10.4" width="12" height="3.2" rx="1.6"/><rect x="4.5" y="15.8" width="8" height="3.2" rx="1.6"/><path d="M15.8 3v18"/>', 
columns: '<rect x="3.5" y="4" width="17" height="16" rx="2.2"/><path d="M9.2 4v16M14.8 4v16"/>', 
help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.4a2.6 2.6 0 0 1 5 1c0 1.7-2.5 2.1-2.5 3.7M12 16.9v.01" stroke-width="2"/>', 
apple: '<path d="M12 7.5C10 5.8 5 6.5 5 12c0 4 2.8 8.5 5.5 8.5 1 0 1-.6 1.5-.6s.5.6 1.5.6c2.7 0 5.5-4.5 5.5-8.5 0-5.5-5-6.2-7-4.5zM12 7.5c0-1.6.7-3 2.2-4"/>',
archive: '<rect x="4" y="3.5" width="16" height="17" rx="2.2"/><path d="M4 12h16M10.5 7.8h3M10.5 16.3h3"/>',
baby: '<circle cx="12" cy="12" r="8.5"/><path d="M9 10.5v.01M15 10.5v.01M9.7 14.4a3.4 3.4 0 0 0 4.6 0M12 3.5c1.5.2 2.3 1.2 1.8 2.4" stroke-width="1.8"/>',
ball: '<circle cx="12" cy="12" r="9"/><path d="M12 3c3 3 3 15 0 18M3 12c3-3 15-3 18 0"/>',
balloon: '<path d="M12 3.5c3.3 0 5.5 2.4 5.5 5.5 0 3.3-2.7 6-5.5 7-2.8-1-5.5-3.7-5.5-7 0-3.1 2.2-5.5 5.5-5.500zM12 16l-.8 2h1.600zM12 18c-1 1.5 1 2 0 3.5"/>',
bandage: '<rect x="2.5" y="8.5" width="19" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M10.5 10.5v.01M13.5 13.5v.01"/>',
bank: '<path d="M3.5 9.5L12 4l8.5 5.5z"/><path d="M6.5 12.5v5M10 12.5v5M14 12.5v5M17.5 12.5v5M3.5 20.5h17"/>',
bar: '<path d="M4 20.5h16M7 20.5v-6.5M12 20.5V6M17 20.5v-10"/>',
basket: '<path d="M4 10h16l-1.6 9a2 2 0 0 1-2 1.6H7.600a2 2 0 0 1-2-1.600zM8 10l2.5-5M16 10l-2.5-5M9 14v3.500M12 14v3.500M15 14v3.5"/>',
bath: '<path d="M3.5 12.5h17v2.5a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4zM6.5 12.5V6a2.5 2.5 0 0 1 5 0M7.5 19v2M16.5 19v2"/>',
beach: '<path d="M12 4a8 8 0 0 1 8 7H4a8 8 0 0 1 8-7z"/><path d="M12 11l-2.4 9.5M15 17.5c1.4-1 3-1 4.5 0"/>',
bed: '<path d="M3.5 19V6.500M3.5 15h17v4M20.5 15v-3a3 3 0 0 0-3-3H10.500v6"/><circle cx="7" cy="11.5" r="1.8"/>',
beer: '<path d="M5.5 6.5h10v13h-10zM15.5 9.500h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2M9 10v6M12 10v6"/>',
bell: '<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.6 2H4.4z"/><path d="M10 20.8a2 2 0 0 0 4 0"/>',
bellOff: '<path d="M6 16.5V11a6 6 0 0 1 9.6-4.8M18 11v5.5l1.6 2H4.4M10 20.8a2 2 0 0 0 4 0M3.5 3.5l17 17"/>',
bike: '<circle cx="6" cy="16" r="3.6"/><circle cx="18" cy="16" r="3.6"/><path d="M6 16l3.5-7h5L18 16M9.5 9L12 16M8 9h-1.5M14.5 9l-1-2.5h2"/>',
bolt: '<path class="wi-a" d="M13.2 3L5.5 13.4h5.8L10.4 21l8.1-10.6h-5.7z"/>',
book: '<path d="M12 6.500C10 4.5 6.5 4 3.5 4.500v14c3-.5 6.5 0 8.5 2 2-2 5.5-2.5 8.5-2v-14c-3-.5-6.5 0-8.5 2zM12 6.500V20.5"/>',
bookmark: '<path d="M6.5 3.500h11v17L12 16.500l-5.5 4z"/>',
bottle: '<path d="M10 3.500h4M10.5 3.500V8L8.5 11v9.500h7V11L13.5 8V3.500M8.5 15h7"/>',
bowl: '<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z"/><path d="M9 4v3M12 3v4M15 4v3"/>',
box: '<path d="M3.5 7.7L12 3l8.5 4.7v8.6L12 21l-8.5-4.7z"/><path d="M3.8 7.8L12 12.5l8.2-4.7M12 12.5V21"/>',
bread: '<path d="M5 10.5a3.5 3.5 0 0 1 2-6.4h10a3.5 3.5 0 0 1 2 6.4V19a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/>',
brick: '<rect x="3.5" y="5" width="17" height="14" rx="1.6"/><path d="M3.5 9.7h17M3.5 14.4h17M9 5v4.7M15 9.7v4.7M9 14.4V19"/>',
broom: '<path d="M15.5 3.5L11 12.5M8 12.5h7.5l3 8H4.5z M8 16.5l-.5 4M11.5 16.5v4M15 16.5l.5 4"/>',
bubbles: '<circle cx="9" cy="14" r="5"/><circle cx="17" cy="7" r="3"/><circle cx="18" cy="17.5" r="1.8"/>',
bucket: '<path d="M5 9h14l-1.5 11h-11zM7 9c0-6 10-6 10 0"/>',
building: '<rect x="5" y="3.5" width="14" height="17" rx="1.6"/><path d="M9 8h.01M12 8h.01M15 8h.01M9 12h.01M12 12h.01M15 12h.01M10 20.5v-4h4v4" stroke-width="2"/>',
bulb: '<path d="M9 17.5h6M10 20.8h4M8.2 14.3A6 6 0 1 1 15.8 14.3c-.8.8-1.3 1.6-1.3 2.7h-5c0-1.1-.5-1.9-1.3-2.7z"/>',
bus: '<rect x="4.5" y="3.5" width="15" height="14.5" rx="3"/><path d="M4.5 11h15M8 15h.01M16 15h.01M7 18v2.5M17 18v2.5" stroke-width="1.8"/>',
cake: '<path d="M4 20.5h16V14a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z"/><path d="M4 16.2c2 1.5 3.6 1.5 4 0 .4 1.5 3.6 1.5 4 0 .4 1.5 3.6 1.5 4 0 .4 1.5 2 1.5 4 0M12 12V9"/><path class="wi-a" d="M12 4.4c.9 1 .9 2.2 0 2.8-.9-.6-.9-1.8 0-2.8z"/>',
call: '<path d="M5.4 4h3.6l1.8 4.6-2.2 1.4a11.5 11.5 0 0 0 5.4 5.4l1.4-2.2 4.6 1.8v3.6a2 2 0 0 1-2.2 2A16 16 0 0 1 3.4 6.2 2 2 0 0 1 5.4 4z"/>',
camera: '<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13.3" r="3.6"/>',
can: '<path d="M5.5 6.5c0-1.2 2.9-2.2 6.5-2.2s6.5 1 6.5 2.2-2.9 2.2-6.5 2.2S5.5 7.7 5.5 6.5zM5.5 6.5v11c0 1.2 2.9 2.2 6.5 2.2s6.5-1 6.5-2.2v-11M5.5 12c0 1.2 2.9 2.2 6.5 2.2s6.5-1 6.5-2.2"/>',
car: '<path d="M5 16.5v-4.2L6.8 7a2 2 0 0 1 1.9-1.4h6.6A2 2 0 0 1 17.2 7l1.8 5.3v4.2zM4 12.5h16M5 16.5v2.5M19 16.5v2.5M7.8 14.5h.01M16.2 14.5h.01" stroke-width="1.8"/>',
card: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h4"/>',
carrot: '<path d="M13.2 7.8L19 5.5 16.2 11M13.2 7.8c-5.8-.7-9.7 7.2-9.7 12.7 5.5 0 13.2-3.8 12.7-9.5M13.2 7.8L16.2 11M10 12l1.6 1.6M7 16l1.6 1.6"/>',
cart: '<path d="M3 4h2.6l2 10.4h9.6l2-7.4H6.6"/><circle cx="9.6" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
chat: '<path d="M4 5.500h16v10.500H9.500L5.5 20v-4H4z"/>',
check: '<circle cx="12" cy="12" r="9"/><path d="M7.8 12.4l3 3 5.6-6"/>',
cheese: '<path d="M3.5 9.5L20.5 4v13.5h-17z"/><path d="M8.5 13.5h.01M13.5 11.5h.01M16.5 14.5h.01" stroke-width="2.4"/>',
choco: '<rect x="5" y="3.5" width="14" height="17" rx="2.2"/><path d="M5 9h14M5 14.5h14M12 3.5v17"/>',
church: '<path d="M12 2.8v4M10.2 4.6h3.6M5 20.5V12l7-4.5 7 4.5v8.5M9.5 20.5v-4a2.5 2.5 0 0 1 5 0v4"/>',
clip: '<path d="M19.8 11.2l-7.9 7.9a4.8 4.8 0 0 1-6.8-6.8l8.8-8.8a3.2 3.2 0 0 1 4.6 4.6l-8.8 8.8a1.6 1.6 0 0 1-2.3-2.3l7.6-7.6"/>',
clipboard: '<rect x="5.5" y="4.5" width="13" height="16.5" rx="2.4"/><rect x="9" y="2.5" width="6" height="4" rx="1.2"/><path d="M9 11.5h6M9 15.5h4"/>',
clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.2l3.4 2"/>',
coffee: '<path d="M5 9.5h11v4.500a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 11h1.500a2.5 2.5 0 0 1 0 5H16M8 3.500c-.8 1 .8 1.5 0 2.8M12 3.500c-.8 1 .8 1.5 0 2.8"/>',
coin: '<circle cx="12" cy="12" r="9"/><path d="M14.8 9a3.6 3.6 0 1 0 0 6M8 11h5.2M8 13.2h5.2"/>',
blinds: '<path d="M4 3.5h16M5 3.5v17M19 3.5v17"/><path d="M5 7.5h14M5 11h14M5 14.5h14M12 14.5v4"/><circle cx="12" cy="19.6" r="1"/>',
switch: '<rect x="2.5" y="7" width="19" height="10" rx="5"/><circle cx="16.5" cy="12" r="2.6"/>',
compass: '<circle cx="12" cy="12" r="9"/><path d="M15.8 8.2l-1.7 5.9-5.9 1.7 1.7-5.9z"/>',
cross: '<path d="M6 6l12 12M18 6L6 18"/>',
cup: '<path d="M5.5 5.5h13l-1.4 14.2a1 1 0 0 1-1 .8H7.9a1 1 0 0 1-1-.8zM5.8 9.5h12.4"/>',
cupcake: '<path d="M6.5 12.5h11L16 20.5H8z"/><path d="M5.5 12.5a3.5 3.5 0 0 1 2-5.6 4.5 4.5 0 0 1 9 0 3.5 3.5 0 0 1 2 5.600z"/>',
cutlery: '<path d="M6.5 3v6.2a2.5 2.5 0 0 0 5 0V3M9 3v18M17 21V3c-2.6 1.5-3.6 4.6-3.6 8.2H17"/>',
doc: '<path d="M14.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14.5 3.5V8H19"/>',
door: '<rect x="6" y="3" width="12" height="18" rx="1.6"/><path d="M14.5 12v.01M4 21h16" stroke-width="2"/>',
dotg: '<circle cx="12" cy="12" r="6" fill="#2E9E6B" stroke="none"/>',
dotr: '<circle cx="12" cy="12" r="6" fill="#D64545" stroke="none"/>',
doty: '<circle cx="12" cy="12" r="6" fill="#E0A800" stroke="none"/>',
dumbbell: '<path d="M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11"/>',
egg: '<path d="M12 3.5c3.6 0 6 5.2 6 9a6 6 0 0 1-12 0c0-3.8 2.4-9 6-9z"/>',
extinguisher: '<path d="M9 8.500h6V20a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1zM11 8.500V5h4l2 1.500M9 12.500h6M9.5 5h1"/>',
eye: '<path d="M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
film: '<rect x="3" y="5" width="18" height="14" rx="2.6"/><path d="M3 9h18M8 5v4M13 5v4M17.5 5v4"/>',
fire: '<path d="M12 21c-3.6 0-6-2.3-6-5.6 0-2.4 1.5-4 2.6-5.4C10 8.3 10.6 6.8 10.4 4.5c2.6 1.3 4.6 3.7 4.9 6.5.9-.6 1.4-1.6 1.5-2.8 1.5 2 2.2 3.6 2.2 5.6 0 3.7-2.7 7.2-7 7.2z"/>',
flag: '<path d="M5.5 21V4M5.5 4.5h13l-2.6 3.8 2.6 3.7h-13"/>',
filter: '<path d="M4 5.5h16l-6.2 7.3v5.4l-3.6 2.3v-7.7z"/>',
flask: '<path d="M9.5 3.500h5M10 3.500V10l-5 8.500A1.5 1.5 0 0 0 6.3 20.500h11.400a1.5 1.5 0 0 0 1.3-2L14 10V3.500M7.5 15.500h9"/>',
flower: '<circle cx="12" cy="12" r="2"/><circle cx="12" cy="6.8" r="2.6"/><circle cx="17" cy="10.5" r="2.6"/><circle cx="15.1" cy="16.4" r="2.6"/><circle cx="8.9" cy="16.4" r="2.6"/><circle cx="7" cy="10.5" r="2.6"/>',
folder: '<path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17.500a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
fuel: '<rect x="4" y="3.8" width="9" height="16.7" rx="1.6"/><path d="M6.8 8h3.4M3 20.5h11M13 9h2.4a1.6 1.6 0 0 1 1.6 1.6V16a1.6 1.6 0 0 0 3.2 0V8.2L17.5 5.5"/>',
game: '<rect x="2.5" y="7.5" width="19" height="10" rx="5"/><path d="M7 10.5v4M5 12.5h4M15.5 11.5h.01M18 13.5h.01" stroke-width="2"/>',
gear: '<path d="M10.3 4.9L10.7 2.5L13.3 2.5L13.7 4.9A7.3 7.3 0 0 1 15.8 5.8L17.8 4.4L19.6 6.2L18.2 8.2A7.3 7.3 0 0 1 19.1 10.3L21.5 10.7L21.5 13.3L19.1 13.7A7.3 7.3 0 0 1 18.2 15.8L19.6 17.8L17.8 19.6L15.8 18.2A7.3 7.3 0 0 1 13.7 19.1L13.3 21.5L10.7 21.5L10.3 19.1A7.3 7.3 0 0 1 8.2 18.2L6.2 19.6L4.4 17.8L5.8 15.8A7.3 7.3 0 0 1 4.9 13.7L2.5 13.3L2.5 10.7L4.9 10.3A7.3 7.3 0 0 1 5.8 8.2L4.4 6.2L6.2 4.4L8.2 5.8A7.3 7.3 0 0 1 10.3 4.9z"/><circle cx="12" cy="12" r="3"/>',
gift: '<rect x="4" y="9.5" width="16" height="10.5" rx="1.6"/><rect x="3" y="6.5" width="18" height="3.5" rx="1.2"/><path d="M12 6.5V20M12 6.5C10.4 3 6.8 3.4 7.6 5.5c.5 1.2 4.4 1 4.4 1s3.9.2 4.4-1c.8-2.1-2.8-2.5-4.4 1z"/>',
glasses: '<circle cx="7" cy="14" r="3.5"/><circle cx="17" cy="14" r="3.5"/><path d="M10.5 14h3M3.5 14L5 8M20.5 14L19 8"/>',
globe: '<circle cx="12" cy="12" r="9"/><path d="M3.5 12h17M12 3c2.6 2.5 3.8 5.5 3.8 9s-1.2 6.5-3.8 9c-2.6-2.5-3.8-5.5-3.8-9S9.4 5.5 12 3z"/>',
hammer: '<path d="M14 4l6 6-2.5 2.5-6-6zM12 9.500L4.5 17a2.2 2.2 0 0 0 3 3l7.5-7.5"/>',
hand: '<path d="M8.2 12V6.2a1.4 1.4 0 0 1 2.8 0V11M11 5V4.2a1.4 1.4 0 0 1 2.8 0V11M13.8 5.4a1.4 1.4 0 0 1 2.8 0V11M16.6 8.2a1.4 1.4 0 0 1 2.8 0v6.3a6.5 6.5 0 0 1-6.5 6.5h-.4a5.5 5.5 0 0 1-4.3-2.1L5.3 15a1.4 1.4 0 0 1 2.2-1.7l.7.8"/>',
headphones: '<path d="M4.5 15v-3a7.5 7.5 0 0 1 15 0v3M4.5 14.500h3v5h-1.500a1.5 1.5 0 0 1-1.5-1.500zM19.5 14.500h-3v5h1.500a1.5 1.5 0 0 0 1.5-1.500z"/>',
heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.1a4.3 4.3 0 0 1 7.5 2.7C19.5 15.4 12 20 12 20z"/>',
hospital: '<rect x="4" y="4.5" width="16" height="16" rx="2"/><path d="M12 8.5v7M8.5 12h7"/>',
ice: '<rect x="5" y="5" width="14" height="14" rx="3.2"/><path d="M8.500 9.500l2.500-1.800M8.500 13l1.500-1"/>',
icecream: '<path d="M7.5 11.5L12 21l4.5-9.5"/><path d="M6.5 11.5a5.5 5.5 0 0 1 11 0z"/><path d="M12 3.5v2.5"/>',
idcard: '<rect x="3" y="5.5" width="18" height="13" rx="2.6"/><circle cx="8.5" cy="11" r="1.8"/><path d="M5.8 16c.5-1.7 1.6-2.4 2.7-2.4s2.2.7 2.7 2.4M14 10.5h4M14 14h3"/>',
key: '<circle cx="8" cy="14.5" r="4"/><path d="M11 11.6l8.5-8.1M16.5 6.4l2.6 2.6M14 9l2 2"/>',
ladder: '<path d="M8.5 3l-2 18M15.5 3l2 18M7.7 8h8.600M7 13h10M6.3 18h11.4"/>',
laptop: '<rect x="5" y="5" width="14" height="10" rx="1.8"/><path d="M2.5 19h19"/>',
leaf: '<path d="M5 19c0-8 4.5-13.5 14.5-14.5C19 14.5 13.5 19 5 19zM5 19l7-7"/>',
lifebuoy: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.6"/><path d="M5.6 5.6l3.9 3.9M18.4 5.6l-3.9 3.9M5.6 18.4l3.9-3.9M18.4 18.4l-3.9-3.9"/>',
link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5M12 14.8v2"/>',
mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.6"/><path d="M3.8 7.2L12 13.4l8.2-6.2"/>',
meat: '<path d="M15.5 3.5a5.5 5.5 0 0 1 0 11 5.5 5.5 0 0 1-3.8-1.5l-5 5.5a1.6 1.6 0 1 1-2.2-2.2l5.5-5A5.5 5.5 0 0 1 15.5 3.500z"/>',
meter: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l3.5-5.5M5.5 13.2h.01M8 8.7h.01M12 7h.01M16 8.7h.01M18.5 13.2h.01" stroke-width="2"/>',
mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3"/>',
moon_z: '<path d="M19 14.500A7 7 0 0 1 9.5 5 7 7 0 1 0 19 14.500z"/><path d="M15 4h4l-4 4.500h4" stroke-width="1.8"/>',
motorbike: '<circle cx="5.5" cy="16" r="3.2"/><circle cx="18.5" cy="16" r="3.2"/><path d="M5.5 16l3-6h4.5l2.5 6M13 10l-1.5-3H9M15.5 7h2l1 3"/>',
mountain: '<path d="M2.5 19.500l6.5-12 4 7 2.5-4 6 9z"/>',
music: '<path d="M9 18V5.5l11-2V16"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
mute: '<path d="M4 10v4h3.500l4.5 3.800V6.200L7.5 10zM16 9.500l5 5M21 9.500l-5 5"/>',
no: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
note: '<path d="M14.5 3.5H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14.5 3.5V8H19M8.5 12.5h7M8.5 16h4.5"/>',
palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.6 0 2.2-1.1 1.6-2.2-.6-1.2 0-2.3 1.4-2.3h2.2a3.3 3.3 0 0 0 3.3-3.4C20.5 7 16.7 3.5 12 3.5z"/><path d="M7.5 12.2h.01M9.8 8h.01M14.5 8h.01" stroke-width="2.2"/>',
pan: '<circle cx="9.5" cy="12" r="6.5"/><path d="M16 12h5.5"/>',
parking: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M10 16.5V8h3a2.8 2.8 0 0 1 0 5.600h-3"/>',
party: '<path d="M4 20.2l4.6-12.4 7.8 7.8z"/><path class="wi-a" d="M13 4.5v2M18.5 9h2M15 9.5l4.2-4.2M10.5 4.2v.01M19.5 13.5v.01"/>',
paw: '<path d="M12 12.4c-2.6 0-4.6 2.5-4.6 4.4 0 1.6 1.4 2.3 2.6 2.3 1 0 1.3-.5 2-.5s1 .5 2 .5c1.2 0 2.6-.7 2.6-2.3 0-1.9-2-4.4-4.6-4.4z"/><circle cx="6" cy="10.3" r="1.5"/><circle cx="9.7" cy="6.3" r="1.5"/><circle cx="14.3" cy="6.3" r="1.5"/><circle cx="18" cy="10.3" r="1.5"/>',
pencil: '<path d="M4 20l1-4.2L16.4 4.4a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z"/><path d="M14.4 6.4l3.2 3.2"/>',
phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M11 18.6h2"/>',
phoneOff: '<rect x="7" y="2.5" width="10" height="19" rx="2.6"/><path d="M11 18.6h2M3.5 3.5l17 17"/>',
picture: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.4"/><circle cx="9" cy="10" r="1.7"/><path d="M4 17.500l5-4.5 4 3.5 3-2.5 4.5 3.5"/>',
piggy: '<path d="M5.5 12.5a6.5 5.2 0 0 1 12.2-2.5l2.3.4-.6 3 1 1.4V17h-2.1l-1.1 2h-2.3l-.4-1.5H10L9.6 19H7.3L6.4 16A5.6 5.6 0 0 1 5.5 12.5z"/><path d="M10 7.3h3M15.4 11.6v.01" stroke-width="2"/>',
pill: '<g transform="rotate(-45 12 12)"><rect x="2.5" y="8.5" width="19" height="7" rx="3.5"/><path d="M12 8.5v7"/></g>',
pine: '<path d="M12 3l-5 6.2h3L5.5 15h4L7 19h10l-2.5-4h4L14 9.2h3zM12 19v2.5"/>',
pizza: '<path d="M12 21L4.5 6.5a17 17 0 0 1 15 0z"/><path d="M10 11h.01M14 12.5h.01M12 16h.01" stroke-width="2.4"/>',
plane: '<path d="M21 3.5L10.5 14M21 3.5l-6.5 17-4-6.5-6.5-4z"/>',
plant: '<path d="M7.5 15.5h9l-1.1 5h-6.8zM12 15.5v-5M12 10.5c0-3 2-4.8 5-4.8 0 3-2 4.8-5 4.8zM12 12.8c0-2.4-1.8-3.6-4.5-3.6 0 2.4 1.8 3.6 4.5 3.6z"/>',
plug: '<path d="M9 3v5M15 3v5M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0zM12 17v4"/>',
plus: '<path d="M12 5v14M5 12h14"/>',
power: '<rect x="3" y="8" width="16" height="8.5" rx="2.2"/><path d="M21.5 11v2.500M7 12.200h4"/>',
printer: '<path d="M7 9V3.500h10V9M7 17H4.500a1 1 0 0 1-1-1v-5.500a1.5 1.5 0 0 1 1.5-1.500h14a1.5 1.5 0 0 1 1.5 1.500V16a1 1 0 0 1-1 1H17M7 14h10v6.500H7z"/>',
pushpin: '<path d="M9 3.5h6l-.8 5.5 3 3.5v1H6.8v-1l3-3.5zM12 13.5V21"/>',
puzzle: '<path d="M9.5 5a2 2 0 0 1 4 0v1.500H17V10h-1.500a2 2 0 0 0 0 4H17v3.500h-3.500V16a2 2 0 0 0-4 0v1.500H6V14h1.500a2 2 0 0 0 0-4H6V6.500h3.500z"/>',
rainbow: '<path d="M3 18a9 9 0 0 1 18 0M6.4 18a5.6 5.6 0 0 1 11.2 0M9.8 18a2.2 2.2 0 0 1 4.4 0"/>',
receipt: '<path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4z"/><path d="M9 8.5h6M9 12h6"/>',
recycle: '<path d="M8 8.500L10.5 4h3l2 3.500M16 8.500h4l-3 5M16 16l-2 4H8l-1-2M5.5 12.500L3.5 16l3 4.500M12 4L9 9M8 16l-3-.5"/>',
repeat: '<path d="M20 12a8 8 0 0 0-14-5.3L4 9M4 4v5h5M4 12a8 8 0 0 0 14 5.3L20 15M20 20v-5h-5"/>',
ring: '<circle cx="12" cy="14.5" r="6"/><path d="M9 6.500l3-3 3 3-3 2.500z"/>',
robot: '<rect x="5" y="8" width="14" height="10.5" rx="3"/><path d="M12 8V4.5M9.5 13h.01M14.5 13h.01M9 18.5V21M15 18.5V21" stroke-width="2"/>',
ruler: '<path d="M3.5 17.500L17.5 3.500l3 3-14 14zM7 14l2 2M10 11l1.5 1.500M13 8l2 2"/>',
scale: '<path d="M12 4v16M8 20h8M5 7h14M5 7l-2.5 6a3 3 0 0 0 5 0zM19 7l-2.5 6a3 3 0 0 0 5 0z"/>',
school: '<path d="M3 9.5L12 5l9 4.5-9 4.5z"/><path d="M6.5 11.6v4.4c1.5 1.7 3.4 2.5 5.5 2.5s4-.8 5.5-2.5v-4.4M21 9.5v5"/>',
scissors: '<circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M8 8.2L20 17.5M8 15.8L20 6.5"/>',
scooter: '<circle cx="6" cy="18" r="2.5"/><circle cx="18.5" cy="18" r="2.5"/><path d="M8.5 18h7.5L15 5.5h2.2M8 15.5h6"/>',
search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L21 21"/>',
shield: '<path d="M12 3l8 3v6c0 5-3.4 8-8 9.5C7.4 20 4 17 4 12V6z"/>',
ship: '<path d="M3.5 14.500h17l-2 5h-13zM6.5 14.500V9h11v5.500M12 9V4M9.5 6.5h5"/>',
signal: '<path d="M5 12a7 7 0 0 1 14 0M8 12a4 4 0 0 1 8 0M12 12v1M12 16.500v4.5"/>',
siren: '<path d="M7 18.500v-6a5 5 0 0 1 10 0v6M5 18.500h14M4 8l1.6 1M20 8l-1.6 1M12 3.500v1.5"/>',
soap: '<rect x="3.5" y="11" width="13" height="8" rx="3"/><circle cx="18.5" cy="6.5" r="2.3"/><circle cx="13.5" cy="5.5" r="1.3"/><circle cx="19.5" cy="11.5" r="1"/>',
sofa: '<path d="M5 11V9a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v2M3.5 12.2A2 2 0 0 1 6 14v1.5h12V14a2 2 0 0 1 2.5-1.8V18h-17zM6 18v2M18 18v2"/>',
sound: '<path d="M4 10v4h3.5l4.5 3.8V6.2L7.5 10zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
sparkles: '<path class="wi-a" d="M10.5 4c.7 4.6 2.4 6.3 7 7-4.6.7-6.3 2.4-7 7-.7-4.6-2.4-6.3-7-7 4.6-.7 6.3-2.4 7-7z"/><path d="M19 3.5v3M17.5 5h3M5.5 17.5v3M4 19h3"/>',
sponge: '<rect x="3.5" y="8" width="17" height="10" rx="3"/><path d="M8 12h.01M12.5 14.5h.01M16.2 11.5h.01M10.5 11h.01M15.5 15h.01" stroke-width="2"/>',
sprout: '<path d="M12 21v-9M12 12c0-4.2 3-6.4 7.2-6.4 0 4.2-3 6.4-7.2 6.4zM12 15.4c0-3.2-2.6-4.8-6.4-4.8 0 3.2 2.6 4.8 6.4 4.8z"/>',
star: '<path d="M12 3.6l2.6 5.3 5.9.9-4.25 4.15 1 5.85L12 17l-5.25 2.8 1-5.85L3.5 9.8l5.9-.9z"/>',
stetho: '<path d="M6 3.5v6a4 4 0 0 0 8 0v-6M5 3.5h2M13 3.5h2M10 13.5v1.8a4.5 4.5 0 0 0 9 0V13"/><circle cx="19" cy="11" r="2"/>',
swim: '<circle cx="16" cy="6" r="1.8"/><path d="M5 12l5-3 3 2.500M3 17c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/>',
syringe: '<path d="M17 3l4 4M15.5 4.5l4 4M18.5 7.5l-9.8 9.8-3.2.7.7-3.2L16 5M3.5 20.5l3-3M10 11l2 2"/>',
tag: '<path d="M3.5 12.4V4.5a1 1 0 0 1 1-1h7.9l8 8-8.9 8.9z"/><circle cx="8" cy="8" r="1.3"/>',
target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
tent: '<path d="M3 20.5L12 4l9 16.5zM12 4v16.5M9 20.5l3-5 3 5"/>',
thumb: '<path d="M8 20.5H4.5v-9H8zM8 11.5l3.2-7a2 2 0 0 1 2.3 2.4L13 10h5.2a2 2 0 0 1 2 2.4l-1.3 6.3a2 2 0 0 1-2 1.8H8"/>',
ticket: '<path d="M3.5 8.500a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v1.500a2 2 0 0 0 0 4v1.500a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V14a2 2 0 0 0 0-4z"/><path d="M14.5 7v10" stroke-dasharray="1.5 2"/>',
toilet: '<path d="M7 3.500h10v6H7zM5 9.500h14c0 5-3 8-7 8s-7-3-7-8zM9 17.500l-.5 3h7l-.5-3"/>',
tooth: '<path d="M7.5 4c-2.2 0-3.5 1.8-3.5 4 0 2 .8 3.2 1.6 5.5.5 1.5.6 6.5 2 6.5 1.3 0 1.2-3.5 2.4-3.5h2c1.2 0 1.1 3.5 2.4 3.5 1.4 0 1.5-5 2-6.5.8-2.3 1.6-3.5 1.6-5.5 0-2.2-1.3-4-3.5-4-1.7 0-2.1.8-4.5.8S9.2 4 7.5 4z"/>',
toy: '<circle cx="12" cy="13.5" r="6.5"/><circle cx="6.5" cy="6" r="2.2"/><circle cx="17.5" cy="6" r="2.2"/><path d="M10 12.500v.01M14 12.500v.01M11 15.500c.7.5 1.3.5 2 0" stroke-width="2"/>',
tp: '<ellipse cx="12" cy="7" rx="6.5" ry="2.8"/><ellipse cx="12" cy="7" rx="2.2" ry="1"/><path d="M5.5 7v9.5c0 1.6 2.9 2.8 6.5 2.8s6.5-1.200 6.5-2.8V7"/>',
train: '<rect x="5.5" y="3.5" width="13" height="14" rx="3"/><path d="M5.5 11h13M9 14.500h.01M15 14.500h.01M8 17.500l-2 3M16 17.500l2 3" stroke-width="1.8"/>',
trash: '<path d="M4 6.5h16M9.5 6.5V4h5v2.5M6 6.5l1 14h10l1-14M10 10.5v6M14 10.5v6"/>',
tray_down: '<path d="M12 4v11M8 11.2l4 4 4-4M4.5 19.5h15"/>',
tray_up: '<path d="M12 15V4M8 7.8l4-4 4 4M4.5 19.5h15"/>',
tree: '<path d="M12 21v-6M8.5 15a4.2 4.2 0 0 1-1-8.2A4.7 4.7 0 0 1 12 3a4.7 4.7 0 0 1 4.5 3.8 4.2 4.2 0 0 1-1 8.2z"/>',
trenddown: '<path d="M3.5 7l5.5 6 4-4 7 8M15.5 17h5v-5"/>',
trendup: '<path d="M3.5 17l5.5-6 4 4 7-8M15.5 7h5v5"/>',
trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0z"/><path d="M8 6H5v1.5A3 3 0 0 0 8 10.5M16 6h3v1.5a3 3 0 0 1-3 3M12 14v3.5M8.5 20.5h7M10 17.5h4"/>',
truck: '<path d="M2.5 6.5h11v10.5h-11zM13.5 10h4l3 3.2V17h-7M6.5 19.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6zM16.5 19.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z"/>',
tv: '<rect x="3" y="5.5" width="18" height="12" rx="2.5"/><path d="M9 21h6M12 17.500v3.5"/>',

tyre: '<circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="12" r="6.6"/><circle cx="12" cy="12" r="1.7"/><path d="M12 10.3V5.4M12 13.7v4.9M13.5 11.15l4.2-2.45M10.5 12.85l-4.2 2.45M13.5 12.85l4.2 2.45M10.5 11.15L6.3 8.7"/>',

tick: '<ellipse cx="12" cy="14" rx="4" ry="5"/><circle cx="12" cy="7.3" r="1.8"/><path d="M8.3 11.5L5 9.5M8 14H4.5M8.3 16.5L5 18.5M15.7 11.5l3.3-2M16 14h3.5M15.7 16.5l3.3 2"/>',
meh: '<circle cx="12" cy="12" r="9"/><path d="M8.8 14.8h6.4M9 9.8h.01M15 9.8h.01" stroke-width="2"/>',
frown: '<circle cx="12" cy="12" r="9"/><path d="M8.5 16.2a4.2 4.2 0 0 1 7 0M9 9.8h.01M15 9.8h.01" stroke-width="2"/>',

undo: '<path d="M9 14L4.5 9.5 9 5"/><path d="M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3.5"/>',
unlock: '<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 7.6-1.8M12 14.8v2"/>',
user: '<circle cx="12" cy="8.2" r="3.7"/><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0"/>',

contacts: '<rect x="4.500" y="3" width="13.500" height="18" rx="2.500"/><path d="M20.500 6.500v2.500M20.500 11v2.500M20.500 15.500V18"/><circle cx="11.250" cy="9.500" r="2.300"/><path d="M7.300 16.700a4 4 0 0 1 7.900 0"/>',
users: '<circle cx="9" cy="8.5" r="3.3"/><path d="M2.8 19.5a6.2 6.2 0 0 1 12.4 0"/><path d="M15.5 5.4a3.3 3.3 0 0 1 0 6.2M17.5 14.2a6 6 0 0 1 3.7 5.3"/>',
walk: '<circle cx="13" cy="4.6" r="1.9"/><path d="M13 8.4l-2.4 5 3.2 2.6.8 5M10.6 13.4L8 15.2M13 8.4l3.4 2.8 2.6.4M11 11.6l-2 .8"/>',
wallet: '<path d="M4 7.5a2 2 0 0 1 2-2h11.5v3M4 7.5V18a2 2 0 0 0 2 2h13.5a1 1 0 0 0 1-1V9.5a1 1 0 0 0-1-1H6a2 2 0 0 1-2-1z"/><path d="M16.8 14.3h.01" stroke-width="2.4"/>',
warn: '<path d="M12 4.2l9 15.6H3z"/><path d="M12 10v4.4M12 17.2v.01" stroke-width="2"/>',
wave: '<path d="M3 12c2.4-3.4 4.6-3.4 6 0s3.6 3.4 6 0 3.6-3.4 6 0"/>',
wifi: '<path d="M3 9.500a13 13 0 0 1 18 0M6 13a8.5 8.5 0 0 1 12 0M9 16.5a4 4 0 0 1 6 0M12 20h.01" stroke-width="1.8"/>',
window: '<rect x="4.5" y="3.5" width="15" height="17" rx="2.4"/><path d="M12 3.5v17M4.5 12h15"/>',
wine: '<path d="M7 3.500h10l-.5 5a4.5 4.5 0 0 1-9 0zM12 13v7M8.5 20.500h7"/>',
wrench: '<g transform="rotate(45 12 12)"><path d="M9.500 2.600v4h5v-4M14.500 2.600A5.200 5.200 0 0 1 14 10.500L13.400 20A1.400 1.400 0 0 1 10.600 20L10 10.500A5.200 5.200 0 0 1 9.500 2.600"/><path d="M12 17.500v.01" stroke-width="2"/></g>',
});

var SYM_MAP = {
'⏰': 'alarm',
'❔': 'alert',
'❗': 'alert',
'❓': 'help',
'❔': 'help',
'🍅': 'apple',
'🍊': 'apple',
'🍋': 'apple',
'🍌': 'apple',
'🍎': 'apple',
'🗄': 'archive',
'🍼': 'baby',
'🎒': 'backpack',
'⚽': 'ball',
'🎾': 'ball',
'🏀': 'ball',
'🛝': 'ball',
'🪀': 'ball',
'🎈': 'balloon',
'🩹': 'bandage',
'🏛': 'bank',
'🏦': 'bank',
'📊': 'bar',
'🔢': 'bar',
'🧺': 'basket',
'🚿': 'bath',
'🛁': 'bath',
'⛱': 'beach',
'🏖': 'beach',
'🏝': 'beach',
'🛏': 'bed',
'🛌': 'bed',
'🍺': 'beer',
'🔔': 'bell',
'🔕': 'bellOff',
'🚲': 'bike',
'🚴': 'bike',
'⚡': 'bolt',
'📖': 'book',
'📚': 'book',
'📜': 'book',
'🔖': 'bookmark',
'🍾': 'bottle',
'🍝': 'bowl',
'🥗': 'bowl',
'🥣': 'bowl',
'📦': 'box',
'📮': 'box',
'🍞': 'bread',
'🥖': 'bread',
'🧱': 'brick',
'🧹': 'broom',
'🫧': 'bubbles',
'🪣': 'bucket',
'🏗': 'building',
'🏙': 'building',
'🏢': 'building',
'🏪': 'building',
'🏬': 'building',
'🏰': 'building',
'💡': 'bulb',
'🚌': 'bus',
'🍰': 'cake',
'🎂': 'cake',
'📅': 'calendar',
'📆': 'calendar',
'🗓': 'calendar',
'☎': 'call',
'📞': 'call',
'📷': 'camera',
'📸': 'camera',
'🥫': 'can',
'🧂': 'can',
'🚐': 'car',
'🚓': 'car',
'🚕': 'car',
'🚗': 'car',
'🚙': 'car',
'💳': 'card',
'🥕': 'carrot',
'🥦': 'carrot',
'🛒': 'cart',
'💬': 'chat',
'🗣': 'chat',
'☑': 'check',
'✅': 'check',
'✔': 'check',
'🧀': 'cheese',
'🍫': 'choco',
'🍬': 'choco',
'⛪': 'church',
'💒': 'church',
'📎': 'clip',
'📋': 'clipboard',
'⌚': 'clock',
'🕐': 'clock',
'🕒': 'clock',
'🕓': 'clock',
'☁': 'cloud',
'☕': 'coffee',
'🍵': 'coffee',
'💰': 'coin',
'💵': 'coin',
'💶': 'coin',
'💸': 'coin',
'🪙': 'coin',
'🔘': 'switch',
'🎚': 'blinds',
'🧭': 'compass',
'❌': 'cross',
'🥛': 'cup',
'🥤': 'cup',
'🧁': 'cupcake',
'🍽': 'cutlery',
'📄': 'doc',
'📰': 'doc',
'🚪': 'door',
'🟢': 'dotg',
'🟩': 'dotg',
'🔴': 'dotr',
'🟡': 'doty',
'💦': 'drop',
'💧': 'drop',
'🚰': 'drop',
'🏋': 'dumbbell',
'🥚': 'egg',
'🧯': 'extinguisher',
'👀': 'eye',
'👁': 'eye',
'🔭': 'far',
'🍿': 'film',
'🎞': 'film',
'🎥': 'film',
'🎬': 'film',
'♨': 'fire',
'🔥': 'fire',
'🏁': 'flag',
'🚩': 'flag',
'❄': 'flake',
'🧪': 'flask',
'🌷': 'flower',
'🌸': 'flower',
'🌺': 'flower',
'🌻': 'flower',
'🌼': 'flower',
'💐': 'flower',
'🌫': 'fog',
'📁': 'folder',
'🗂': 'folder',
'⛽': 'fuel',
'🎮': 'game',
'🎲': 'game',
'⚙': 'gear',
'🎀': 'gift',
'🎁': 'gift',
'🛍': 'gift',
'👓': 'glasses',
'🌍': 'globe',
'🌐': 'globe',
'⛏': 'hammer',
'🔨': 'hammer',
'✋': 'hand',
'👋': 'hand',
'🙋': 'hand',
'🙏': 'hand',
'🤝': 'hand',
'🎧': 'headphones',
'♥': 'heart',
'❤': 'heart',
'💓': 'heart',
'💖': 'heart',
'💚': 'heart',
'💛': 'heart',
'💜': 'heart',
'🏘': 'home',
'🏚': 'home',
'🏠': 'home',
'🏡': 'home',
'🏥': 'hospital',
'⌛': 'hourglass',
'⏳': 'hourglass',
'🧊': 'ice',
'🍦': 'icecream',
'🍨': 'icecream',
'🪪': 'idcard',
'🧥': 'jacket',
'🔑': 'key',
'🗝': 'key',
'🪜': 'ladder',
'💻': 'laptop',
'🖥': 'laptop',
'🍁': 'leaf',
'🍂': 'leaf',
'🛟': 'lifebuoy',
'🔗': 'link',
'🔐': 'lock',
'🔒': 'lock',
'✉': 'mail',
'📨': 'mail',
'🍖': 'meat',
'🥩': 'meat',
'🦴': 'meat',
'📟': 'meter',
'🎙': 'mic',
'🌙': 'moon',
'💤': 'moon_z',
'😴': 'moon_z',
'🏍': 'motorbike',
'🛵': 'motorbike',
'⛰': 'mountain',
'⛷': 'mountain',
'🏔': 'mountain',
'🎡': 'music',
'🎵': 'music',
'🎶': 'music',
'🎸': 'music',
'🔇': 'mute',
'⛔': 'no',
'🚫': 'no',
'📝': 'note',
'🎨': 'palette',
'🍳': 'pan',
'🅿': 'parking',
'⛅': 'part',
'🌤': 'part',
'🎉': 'party',
'🎊': 'party',
'🥳': 'party',
'🐾': 'paw',
'✍': 'pencil',
'✏': 'pencil',
'📱': 'phone',
'📲': 'phone',
'📴': 'phoneOff',
'🖼': 'picture',
'🐷': 'piggy',
'💊': 'pill',
'📍': 'pin',
'🗺': 'pin',
'🎄': 'pine',
'🎅': 'pine',
'🍕': 'pizza',
'✈': 'plane',
'🛰': 'plane',
'🌵': 'plant',
'🌾': 'plant',
'🪴': 'plant',
'🔌': 'plug',
'➕': 'plus',
'🔋': 'power',
'🪫': 'power',
'🖨': 'printer',
'📌': 'pushpin',
'🧷': 'pushpin',
'🧩': 'puzzle',
'🌦': 'rain',
'🌧': 'rain',
'🌈': 'rainbow',
'🧾': 'receipt',
'♻': 'recycle',
'🔁': 'repeat',
'🔄': 'repeat',
'💍': 'ring',
'🤖': 'robot',
'📏': 'ruler',
'📐': 'ruler',
'⚖': 'scale',
'🎓': 'school',
'🏫': 'school',
'✂': 'scissors',
'🛴': 'scooter',
'🔍': 'search',
'🔎': 'search',
'🛡': 'shield',
'⛵': 'ship',
'🚢': 'ship',
'👔': 'shirt',
'👕': 'shirt',
'👖': 'shirt',
'👗': 'shirt',
'👚': 'shirt',
'👜': 'shirt',
'👟': 'shirt',
'🧦': 'shirt',
'🩳': 'shorts',
'📡': 'signal',
'🆘': 'siren',
'🚑': 'siren',
'🚒': 'siren',
'🚨': 'siren',
'😂': 'smile',
'😊': 'smile',
'😎': 'smile',
'😮': 'smile',
'🙂': 'smile',
'🤗': 'smile',
'🧼': 'soap',
'🛋': 'sofa',
'🪑': 'sofa',
'🎤': 'sound',
'🔊': 'sound',
'✨': 'sparkles',
'🆕': 'sparkles',
'🧽': 'sponge',
'🌱': 'sprout',
'🌿': 'sprout',
'🍃': 'sprout',
'⭐': 'star',
'🌟': 'star',
'🩺': 'stetho',
'⛈': 'storm',
'💼': 'suitcase',
'🧳': 'suitcase',
'☀': 'sun',
'🌞': 'sun',
'🌅': 'sunrise',
'🌇': 'sunrise',
'🧴': 'sunscreen',
'🏊': 'swim',
'💉': 'syringe',
'🩸': 'syringe',
'🏷': 'tag',
'🎯': 'target',
'⛺': 'tent',
'🏕': 'tent',
'🌡': 'thermo',
'🤒': 'thermo',
'👍': 'thumb',
'💪': 'thumb',
'🙌': 'thumb',
'🎟': 'ticket',
'🎫': 'ticket',
'🚽': 'toilet',
'🦷': 'tooth',
'🪥': 'tooth',
'🧸': 'toy',
'🧻': 'tp',
'🚆': 'train',
'🚉': 'train',
'🚊': 'train',
'🗑': 'trash',
'⬇': 'tray_down',
'📥': 'tray_down',
'⬆': 'tray_up',
'📤': 'tray_up',
'🌳': 'tree',
'🌴': 'tree',
'🪵': 'tree',
'📉': 'trenddown',
'📈': 'trendup',
'🏅': 'trophy',
'🏆': 'trophy',
'🚚': 'truck',
'🚛': 'truck',
'📺': 'tv',
'🛞': 'tyre',
'↩': 'undo',
'🕷': 'tick',
'😐': 'meh',
'🙁': 'frown',
'☔': 'umbrella',
'🔓': 'unlock',
'👤': 'user',
'👥': 'users',
'📇': 'contacts',
'🕶': 'uv',
'🏃': 'walk',
'🚶': 'walk',
'🥾': 'walk',
'👛': 'wallet',
'⚠': 'warn',
'🌊': 'water',
'〰': 'wave',
'📶': 'wifi',
'🛜': 'wifi',
'🌀': 'wind',
'🌬': 'wind',
'💨': 'wind',
'🪟': 'window',
'🛤': 'lanes',
'🎛': 'columns',
'🍷': 'wine',
'👷': 'wrench',
'🔧': 'wrench',
'🛠': 'wrench',
};


(function symCurrencyCoin() {
var sym = '';
try { sym = String((window.PINN_REGION && PINN_REGION.symbol) || '').trim(); } catch (e) { sym = ''; }
if (!sym || sym === '\u20ac' || sym.length > 4) return;
var size = sym.length === 1 ? 11 : sym.length === 2 ? 8.4 : sym.length === 3 ? 6.6 : 5.4;
var esc = sym.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
WX_ICON_PATHS.coin = '<circle cx="12" cy="12" r="9"/><text x="12" y="12.4" text-anchor="middle" dominant-baseline="central" fill="currentColor"'
+ ' stroke="none" font-size="' + size + '" font-weight="600" font-family="Inter, system-ui, sans-serif">' + esc + '</text>';
})();

var SYM_SKIP = 'script,style,textarea,input,select,option,svg,title,noscript,[contenteditable],[data-keep-emoji],'
+ '.sym,.chat-text,.chat-quote-text';

var SYM_RE = /\p{Extended_Pictographic}(?:\uFE0F|[\u{1F3FB}-\u{1F3FF}])?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*/gu;
var SYM_PRES = /^\p{Emoji_Presentation}/u;

function symName(e) {
var key = e.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, '');
var name = SYM_MAP[key];
if (!name) return '';


if (key.codePointAt(0) < 0x10000 && !SYM_PRES.test(key) && e.indexOf('\uFE0F') < 0) return '';
return name;
}

function symEsc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function symHtml(emoji, name) {
return '<span class="sym" data-e="' + name + '">' + wxIcon(name, 'sym-i') + '<span class="sym-t">' + emoji + '</span></span>';
}

function symOption(node, s) {
var out = s.replace(SYM_RE, function (e) { return symName(e) ? '' : e; });
if (out === s || !out.trim()) return false; 
node.nodeValue = out.replace(/^\s+/, '');
return true;
}

function symText(node) {
var s = node.nodeValue;
if (!s || s.length > 4000) return false;
SYM_RE.lastIndex = 0;
if (!SYM_RE.test(s)) return false;
var par = node.parentElement;
if (par && par.nodeName === 'OPTION' && !par.closest('[data-keep-emoji]')) return symOption(node, s);
if (!par || par.closest(SYM_SKIP)) return false;
var html = '', last = 0, hit = false, m;
SYM_RE.lastIndex = 0;
while ((m = SYM_RE.exec(s))) {
var name = symName(m[0]);
if (!name) continue;
hit = true;
html += symEsc(s.slice(last, m.index)) + symHtml(m[0], name);
last = m.index + m[0].length;
}
if (!hit) return false;
html += symEsc(s.slice(last));
var tpl = document.createElement('template');
tpl.innerHTML = html;
node.parentNode.replaceChild(tpl.content, node);
return true;
}

function symScan(root) {
if (!root) return;
if (root.nodeType === 3) { symText(root); return; }
if (root.nodeType !== 1) return;

var inSelect = /^(SELECT|OPTION|OPTGROUP)$/.test(root.nodeName) || (root.parentElement && root.parentElement.closest('select'));
if (root.closest(SYM_SKIP) && !(inSelect && !root.closest('[data-keep-emoji]'))) return;
var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
acceptNode: function (n) {
var p = n.parentNode;
return p && /^(SCRIPT|STYLE|TEXTAREA|SVG|TITLE)$/i.test(p.nodeName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
}
});
var list = [], n;
while ((n = w.nextNode())) list.push(n);
list.forEach(symText);
}



var symTintQ = [], symTintTimer = 0;
function symTintOn(svg) {
var c = getComputedStyle(svg).color.match(/[\d.]+/g) || [];
var lum = c.length > 2 ? (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255 : 0;
return lum < 0.6 && (c.length < 4 || Number(c[3]) > 0.4);
}
function symTintApply(svg, on) {
if (on && !svg.hasAttribute('data-w')) {
svg.setAttribute('data-w', '1');
Array.prototype.forEach.call(svg.children, function (el) {
if (el.hasAttribute('fill')) return; 
var t = el.tagName.toLowerCase();
var closed = t === 'circle' || t === 'rect' || t === 'ellipse' || t === 'polygon' || (t === 'path' && /[zZ]/.test(el.getAttribute('d') || ''));
el.classList.add(closed ? 'wf' : 'wo');
});
}
svg.setAttribute('data-t', on ? '1' : '0');
}
function symTintRun() {
symTintTimer = 0;
var list = symTintQ; symTintQ = [];
if (document.documentElement.classList.contains('dark')) return;
var targets = [], seen = new Set();
function add(svg) { if (!seen.has(svg)) { seen.add(svg); targets.push(svg); } }
list.forEach(function (n) {
if (n.nodeType !== 1) return;
if (n.matches('svg.wi')) { if (!n.hasAttribute('data-t')) add(n); }
else n.querySelectorAll('svg.wi:not([data-t])').forEach(add);
});
if (!targets.length) return;


var decisions = targets.map(symTintOn);
targets.forEach(function (svg, i) { symTintApply(svg, decisions[i]); });
}
function symTintQueue(n) {
symTintQ.push(n);
if (!symTintTimer) symTintTimer = setTimeout(symTintRun, 30);
}
function symInit() {
if (typeof MutationObserver === 'undefined' || !document.body) return;
symScan(document.body);
symTintQueue(document.body);
new MutationObserver(function (list) {
list.forEach(function (r) {
if (r.type === 'characterData') symText(r.target);
else r.addedNodes.forEach(function (n) { symScan(n); symTintQueue(n); });
});
}).observe(document.body, { childList: true, characterData: true, subtree: true });

var wasDark = document.documentElement.classList.contains('dark');
new MutationObserver(function () {
var dark = document.documentElement.classList.contains('dark');
if (dark === wasDark) return;
wasDark = dark;
document.querySelectorAll('svg.wi[data-t]').forEach(function (s) { s.removeAttribute('data-t'); });
symTintQueue(document.body);
}).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', symInit);
else symInit();
(window.PINN_PARTS = window.PINN_PARTS || []).push('symbols');

;
/* js/symbols2.js */


Object.assign(WX_ICON_PATHS, {

herb: '<path d="M12 21V9"/><path d="M12 9c0-3 2-5 5-5 0 3-2 5-5 5zM12 14c0-3-2-5-5-5 0 3 2 5 5 5zM12 18.500c0-2.500 1.500-4 4-4 0 2.500-1.500 4-4 4z"/>',
cactus: '<path d="M9.500 21V6a2.500 2.500 0 0 1 5 0v15z"/><path d="M9.500 13H8a2 2 0 0 1-2-2V9.500M14.500 16h1.500a2 2 0 0 0 2-2v-2.500M5 21h14"/>',
palm: '<path d="M12 21c0-5 .5-8 1.500-11"/><path d="M13.500 10c-1-3-4-4-7-3.500 2.500 0 4.500 1.500 5.500 3.500zM13.500 10c1-3 4-4 7-3.500-2.500 0-4.500 1.500-5.500 3.500zM13.500 10c-.5-2.500.5-5 3-6.500-2 1.500-2.500 4-2.500 6zM13.500 10C12 8 9.500 6 7 5.500c2 1.500 3.500 3 5 5z"/>',
tulip: '<path d="M8.500 4.500c0 4 1 6.500 3.500 6.500s3.500-2.500 3.500-6.500l-2 1.500-1.500-2-1.500 2z"/><path d="M12 11v10"/><path d="M12 18c-3 0-4.500-1.500-5-4 3 0 4.500 1 5 4zM12 16c2.500 0 4-1 4.500-3.500-2.500 0-4 1-4.500 3.500z" class="wi-b"/>',
sunflower: '<circle cx="12" cy="9.500" r="3"/><path class="wi-a" d="M12 2.500v2M12 14.500v2M5.500 9.500h2M16.500 9.500h2M7.400 4.900l1.400 1.400M15.200 12.700l1.400 1.400M16.600 4.900l-1.400 1.400M8.800 12.700l-1.400 1.400"/><path d="M12 16.500V21"/><path class="wi-b" d="M12 19.500c-2 0-3.200-1-3.700-2.500 2 0 3.200.8 3.700 2.500z"/>',
rose: '<circle cx="12" cy="8.500" r="4.500"/><path d="M12 8.500a1.800 1.800 0 1 1-1.800 1.800M12 13v8"/><path class="wi-b" d="M12 18c-2.500 0-4-1-4.500-3 2.500 0 4 .8 4.500 3z"/>',
lavender: '<path class="wi-a" d="M12 2.500c1.500 1 1.500 3.500 0 4.500-1.500-1-1.500-3.500 0-4.500zM8.500 7c1.500 1 1.500 3.500 0 4.500C7 10.500 7 8 8.500 7zM15.500 7c1.500 1 1.500 3.500 0 4.500-1.500-1-1.500-3.500 0-4.500z"/><path d="M12 7v14M12 17.500l-3-2M12 15l3-2"/>',
clover: '<circle cx="9" cy="8.500" r="3"/><circle cx="15" cy="8.500" r="3"/><circle cx="9" cy="14" r="3"/><circle cx="15" cy="14" r="3"/><path d="M12 12l.8 9"/>',
mushroom: '<path d="M4 12.500a8 7.500 0 0 1 16 0z"/><path d="M9.500 12.500v5a1.500 1.500 0 0 0 1.500 1.500h2a1.500 1.500 0 0 0 1.500-1.500v-5"/><path class="wi-w" d="M8.500 9.500h.01M13 8h.01M16 10.500h.01" stroke-width="2.600"/>',
tomato: '<circle cx="12" cy="13.500" r="7"/><path class="wi-b" d="M12 6.500c-1.500-.5-2.500-1.500-3-3.500l3 1.500 3-1.500c-.5 2-1.500 3-3 3.500z"/>',
strawberry: '<path d="M12 21c-4-2-6.500-6-6.500-9.500A3 3 0 0 1 8.500 8.500h7a3 3 0 0 1 3 3C18.500 15 16 19 12 21z"/><path class="wi-b" d="M8.500 8.500L12 6.500l3.500 2M12 6.500V4"/><path class="wi-w" d="M9.500 12h.01M12 14h.01M14.500 12h.01M11 17h.01M13.500 17h.01"/>',
corn: '<path d="M12 3c3 2 4 6 4 10 0 4-1.500 6-4 8-2.500-2-4-4-4-8 0-4 1-8 4-10z"/><path d="M8.300 9h7.400M8 13h8M12 3v18"/><path class="wi-b" d="M12 21c-3-1-5-3-5.500-6.500M12 21c3-1 5-3 5.500-6.500"/>',
chili: '<path d="M5 20.500C14 21 19.500 15 18 7c-1.500-.5-2.500.2-3 1.500C14.500 14 11 18.500 5 20.500z"/><path class="wi-b" d="M18 7c.5-1.500 0-3-1.500-3.500"/>',

sedan: '<path d="M2.500 17v-3.500c0-.8.500-1.400 1.300-1.600L7 11l2-3.200A2 2 0 0 1 10.700 7h3.300a2 2 0 0 1 1.600.8L18 11l2.500.8c.7.2 1 .8 1 1.500V17z"/><path class="wi-w" d="M9.800 8.800L8.600 11H13V8.800zM14.200 8.800V11h3.200l-1.600-2.200z"/><circle class="wi-w" cx="7" cy="17" r="2.200"/><circle class="wi-w" cx="17" cy="17" r="2.200"/>',
suv: '<path d="M2.500 17v-4.500c0-.8.500-1.400 1.300-1.600L6 10.200l1.500-2.700a2 2 0 0 1 1.700-1h7.600c.7 0 1.300.3 1.700.9L20 10.500l1 .5c.5.300.5.700.5 1.200V17z"/><path d="M8.500 4.500h8"/><path class="wi-w" d="M9.300 8l-1.200 2.500H13V8zM14.200 8v2.500h3.800L16.500 8z"/><circle class="wi-w" cx="7" cy="17" r="2.300"/><circle class="wi-w" cx="17" cy="17" r="2.300"/>',
van: '<path d="M2.500 17V8a2 2 0 0 1 2-2H14l5.500 5.500c.6.500 1 1.200 1 2V17z"/><path class="wi-w" d="M5.500 8.500h5v3h-5zM14 8.500l3 3h-3z"/><circle class="wi-w" cx="7" cy="17" r="2.200"/><circle class="wi-w" cx="17" cy="17" r="2.200"/>',
pickup: '<path d="M2.500 17v-6h8V9.500c.5-.8 1.400-1.500 2.500-1.500h3.200l3 3 2 .5c.6.200 1 .8 1 1.500V17z"/><path class="wi-w" d="M13 9.500v1.500h4l-1.500-1.500z"/><circle class="wi-w" cx="7" cy="17" r="2.200"/><circle class="wi-w" cx="17.500" cy="17" r="2.200"/>',
sports: '<path d="M2.500 16.500v-2.500l3.500-1.500 4-2.300c1.300-.7 2.700-1 4.200-.9 1.500.1 2.600.7 3.500 1.600l3.300 1 1 1.300v3.300z"/><path class="wi-w" d="M10.500 10.500l3-1.200c1 0 1.800.3 2.500 1.200z"/><circle class="wi-w" cx="7" cy="16.500" r="2.200"/><circle class="wi-w" cx="17" cy="16.500" r="2.200"/>',
taxi: '<path d="M2.500 17v-3.500c0-.8.500-1.400 1.300-1.600L7 11l2-3.200A2 2 0 0 1 10.700 7h3.300a2 2 0 0 1 1.600.8L18 11l2.500.8c.7.2 1 .8 1 1.500V17z"/><path class="wi-a" d="M10.500 7V5h3v2z"/><path class="wi-w" d="M9.800 8.800L8.600 11H13V8.800zM14.200 8.800V11h3.200l-1.600-2.200z"/><circle class="wi-w" cx="7" cy="17" r="2.200"/><circle class="wi-w" cx="17" cy="17" r="2.200"/>',
tractor: '<circle cx="7" cy="16" r="4"/><circle class="wi-w" cx="7" cy="16" r="1.200"/><circle cx="18.500" cy="17.500" r="2.200"/><path d="M9.500 12.500V6.500H14l1 5.500M15 12h5.500v3.300M10 17.500h6.300M19 12V8"/>',
caravan: '<path d="M2.500 17V9a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v8z"/><path class="wi-w" d="M6 10h4.500v3H6zM13 10h3v7h-3z"/><path d="M19.500 15.500H22"/><circle class="wi-w" cx="9" cy="17" r="2.200"/>',
ebike: '<circle class="wi-w" cx="6" cy="16" r="3.600"/><circle class="wi-w" cx="18" cy="16" r="3.600"/><path d="M6 16l3.500-7h5L18 16M9.500 9L12 16M8 9h-1.500"/><path class="wi-a" d="M14.500 3.500l-2.200 3h2.600l-2.200 3"/>'
});
Object.assign(SYM_MAP, {
'🌿': 'herb', '🌵': 'cactus', '🌴': 'palm', '🌷': 'tulip', '🌻': 'sunflower', '🌹': 'rose', '🪻': 'lavender',
'🌲': 'pine', '🍀': 'clover', '🍄': 'mushroom', '🍅': 'tomato', '🍓': 'strawberry', '🌽': 'corn', '🌶': 'chili',
'🚘': 'sedan', '🚙': 'suv', '🚐': 'van', '🛻': 'pickup', '🏎': 'sports', '🚕': 'taxi', '🚜': 'tractor', '🛖': 'caravan', '🚴': 'ebike'
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('symbols2');

;
/* js/symbols3.js */


Object.assign(WX_ICON_PATHS, {

person: '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20.500c.7-4.200 3.700-6.300 7.500-6.300s6.800 2.100 7.500 6.300z"/>',
man: '<circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20.500c.7-4.200 3.700-6.300 7.500-6.300s6.800 2.100 7.500 6.300z"/><path d="M8.300 7.800c.7-3.400 6.700-3.400 7.400 0"/>',
woman: '<circle cx="12" cy="8.500" r="3.800"/><path d="M8.200 8.500v8M15.800 8.500v8"/><path d="M4.500 20.500c.7-4.200 3.700-5.300 7.500-5.300s6.800 1.100 7.500 5.300z"/>',
boy: '<circle cx="12" cy="10" r="3.400"/><path d="M5.500 20.500c.6-3.600 3-5.400 6.500-5.400s5.900 1.800 6.500 5.400z"/><path d="M9 9c.6-2.600 5.400-2.600 6 0"/>',
girl: '<circle cx="12" cy="10" r="3.400"/><circle cx="6.800" cy="11.500" r="1.400"/><circle cx="17.200" cy="11.500" r="1.400"/><path d="M5.500 20.500c.6-3.600 3-5.400 6.500-5.400s5.900 1.800 6.500 5.400z"/>',
grandpa: '<circle cx="12" cy="8.500" r="3.800"/><circle cx="10.200" cy="8.800" r="1.100"/><circle cx="13.800" cy="8.800" r="1.100"/><path d="M11.300 8.800h1.400M8.200 8.500v-.4M15.800 8.500v-.4"/><path d="M4.500 20.500c.7-4.200 3.700-6.300 7.500-6.300s6.800 2.100 7.500 6.300z"/>',
grandma: '<circle cx="12" cy="9" r="3.800"/><circle cx="12" cy="3.600" r="1.700"/><circle cx="10.200" cy="9.300" r="1.100"/><circle cx="13.800" cy="9.300" r="1.100"/><path d="M11.300 9.300h1.400"/><path d="M4.500 20.500c.7-4.200 3.700-6 7.500-6s6.800 1.800 7.500 6z"/>',
family: '<circle cx="7.500" cy="6.500" r="2.500"/><circle cx="16.500" cy="6.500" r="2.500"/><circle cx="12" cy="14" r="1.900"/><path d="M2.800 17.500c.4-3.200 2-4.800 4.700-4.800 1.200 0 2.200.4 3 1.100M21.200 17.500c-.4-3.200-2-4.800-4.700-4.800-1.200 0-2.200.4-3 1.100"/><path d="M8.800 21.500c.3-2.600 1.400-3.800 3.200-3.800s2.900 1.200 3.200 3.800z"/>',
comb: '<path d="M3.500 9.500h17v3h-17z"/><path d="M6 12.500v5M9 12.500v5M12 12.500v5M15 12.500v5M18 12.500v5"/>',
duo: '<circle cx="7.500" cy="7.500" r="2.900"/><circle cx="16.500" cy="7.500" r="2.900"/><path d="M2.500 19.500c.4-3.800 2.300-5.600 5-5.600s4.600 1.800 5 5.600zM11.500 19.500c.4-3.800 2.300-5.600 5-5.600s4.600 1.800 5 5.600z"/>',

dog: '<path d="M7.500 5.500h9c1.700 0 2.500 1.500 2.500 3.500v3.500c0 4.200-2.700 7-7 7s-7-2.800-7-7V9c0-2 .8-3.500 2.500-3.500z"/><path d="M7.500 6.500C5 6 3.500 8 3.800 12c.2 2 1.300 2.800 2.500 2.300M16.500 6.500c2.500-.5 4 1.500 3.700 5.500-.2 2-1.300 2.800-2.500 2.300"/><path d="M9.300 10.500h.01M14.700 10.500h.01" stroke-width="2.400"/><path class="wi-a" d="M10.300 13.800h3.400l-1.700 2z"/><path d="M12 15.800v1c0 1-1.300 1.500-2 .8M12 16.800c0 1 1.300 1.500 2 .8"/>',
cat: '<path d="M4.500 9.500V3.800l4.200 3h6.600l4.200-3v5.700c0 6-3 11-7.500 11s-7.500-5-7.500-11z"/><path d="M9 11.500h.01M15 11.500h.01" stroke-width="2.400"/><path class="wi-a" d="M11 14.200h2l-1 1.200z"/><path d="M12 15.400v1M10.300 17c.8.7 2.600.7 3.400 0M2.500 13.500l3.500.8M2.500 16.500l3.500-.6M21.500 13.500l-3.500.8M21.500 16.500l-3.500-.6"/>',
rabbit: '<path d="M8.800 10C7.500 5 7.700 2.500 9.300 2.500s2.600 3 2.600 7.500zM15.200 10c1.300-5 1.100-7.500-.5-7.500s-2.600 3-2.600 7.500z"/><circle cx="12" cy="14.500" r="6.200"/><path d="M9.700 13.500h.01M14.300 13.500h.01" stroke-width="2.400"/><path class="wi-a" d="M11 16h2l-1 1.100z"/><path d="M12 17.100v.8M10.600 18.400c.8.5 2 .5 2.800 0"/>',
hamster: '<circle cx="12" cy="13.500" r="8"/><circle cx="6.800" cy="6.500" r="2.200"/><circle cx="17.200" cy="6.500" r="2.200"/><path d="M9.200 11.500h.01M14.800 11.500h.01" stroke-width="2.400"/><path class="wi-a" d="M11 14h2l-1 1.200z"/><path d="M12 15.200v1M10.500 17c.8.6 2.200.6 3 0"/>',
bird: '<path d="M4.500 14c0-4.500 3.200-8 7.500-8 3.200 0 5.500 2 6 5l2.500 1.100-2.500.9c-.5 4-3.700 6.500-7.500 6.500-3.300 0-6-2.300-6-5.500z"/><path d="M15 9.800h.01" stroke-width="2.400"/><path d="M8 13.500c1.600 2 4.200 2 5.800.2M10 20v1.600M14 20v1.600"/>',
chick: '<circle cx="12" cy="13" r="7.500"/><path d="M9.300 11.800h.01M14.700 11.800h.01" stroke-width="2.400"/><path class="wi-a" d="M10.300 14.200l1.700 2 1.700-2z"/><path d="M12 5.500c-.4-1.500.4-2.600 1.800-2.900M12 5.500c-.9-1.200-2-1.500-3.200-1.200M9.500 20.500v1.200M14.500 20.500v1.200"/>',
fish: '<path d="M2.500 12c2.500-4 6.500-5.500 10-4 1.300.6 2.300 1.500 3 2.500l5-3.500v10l-5-3.500c-.7 1-1.700 1.900-3 2.500-3.500 1.500-7.500 0-10-4z"/><path d="M6.500 11.200h.01" stroke-width="2.400"/><path d="M10.500 9.500c1 1.600 1 3.400 0 5"/>',
horse: '<path d="M7 20.500V12c0-4.500 2.500-8 6.500-8.500l1.500 2.500c2 .5 4 2 4.500 4.500l-3 .5-1.500 2.500L14 15v5.500z"/><path d="M13.200 8.500h.01" stroke-width="2.400"/><path d="M7 9c-1.300 1-1.800 3.200-1.500 5.500"/>',
turtle: '<path d="M4 15c0-4 3.500-7 8-7s8 3 8 7z"/><path d="M9 9v6M15 9v6M5.500 11.800h13"/><path d="M20 12.500c1.600-.7 2.700.2 2.700 1.300s-1.100 1.700-2.700 1.200M7 15v3M17 15v3"/>',
snake: '<path d="M18 5.500c-1.500-1.700-4.600-1.200-5.200.9-.6 2.100 1.200 3.200 3.200 3.800 2.400.7 3.200 2.700 1.400 4.300-1.500 1.300-4 1.200-6.300 1.200-2.700 0-5.100 1.200-5.100 3.200s2.700 2.600 4.300 2.600"/><path d="M17.200 5.800h.01" stroke-width="2.400"/>'
});
Object.assign(SYM_MAP, {
'🧑': 'person', '🧒': 'boy', '👦': 'boy', '👧': 'girl', '👨': 'man', '👩': 'woman', '👴': 'grandpa', '👵': 'grandma', '👶': 'baby',
'👨‍👩‍👧': 'family', '👨‍👩‍👦': 'family', '👨‍👩‍👧‍👦': 'family', '👪': 'family', '🧑‍🤝‍🧑': 'duo', '👫': 'duo', '💑': 'duo', '🧑‍🍼': 'person',
'💇': 'comb', '💇‍♀': 'comb', '💇‍♂': 'comb',
'🐶': 'dog', '🐕': 'dog', '🦮': 'dog', '🐩': 'dog', '🐕‍🦺': 'dog',
'🐱': 'cat', '🐈': 'cat', '🐈‍⬛': 'cat',
'🐰': 'rabbit', '🐇': 'rabbit',
'🐹': 'hamster', '🐭': 'hamster', '🐁': 'hamster', '🐿': 'hamster', '🦔': 'hamster',
'🐦': 'bird', '🦜': 'bird', '🦉': 'bird', '🐓': 'bird', '🐤': 'chick', '🐣': 'chick', '🐥': 'chick',
'🐠': 'fish', '🐟': 'fish', '🐡': 'fish',
'🐴': 'horse', '🐎': 'horse',
'🐢': 'turtle', '🐍': 'snake', '🦎': 'snake'
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('symbols3');

;
/* js/scenes.js */


var SC_COLORS = ['#D64545', '#3B7EA1', '#2F9E5B', '#D9A21B', '#E9ECEF', '#8E6BBF', '#E07A3D', '#8A929C'];
var SC_GLASS = '#CFE8F7', SC_TYRE = '#2B2F36', SC_HUB = '#C9CED4';
function scWheel(x, y, r) {
return '<circle cx="' + x + '" cy="' + y + '" r="' + (r || 3.3) + '" fill="' + SC_TYRE + '"/><circle cx="' + x + '" cy="' + y + '" r="' + ((r || 3.3) * 0.38) + '" fill="' + SC_HUB + '"/>';
}

function scLights() {
return '<rect x="1.6" y="11.5" width="2.6" height="2.2" rx="1" fill="#FFE27A"/><rect x="40" y="11.5" width="2.4" height="2.2" rx="1" fill="#FF6B5E"/>';
}
var SC_FIGS = {
car: function (c) {
return '<path d="M2 16.200v-3.700c0-1.3 1-2.2 2.2-2.400L10 9l4-4.500c.8-.9 1.7-1.1 2.7-1.100h10.200c1.1 0 2 .4 2.7 1.300L33 9l6.6 1c1.6.3 2.4 1.3 2.4 2.800v3.400z" fill="' + c + '"/>'
+ '<path d="M14.9 9l2.7-3.600H22V9zM24 9V5.400h3.200L30.4 9z" fill="' + SC_GLASS + '"/>' + scLights() + scWheel(11, 16.6) + scWheel(33, 16.6);
},
hatch: function (c) {
return '<path d="M2.5 16.200v-3.500c0-1.3 1-2.2 2.2-2.400L10 9l3.5-4.300c.8-1 1.7-1.2 2.7-1.200H27c1.3 0 2.2.5 2.8 1.500l2.7 4.5 6.4.9c1.7.3 2.6 1.4 2.6 3v3.800z" fill="' + c + '"/>'
+ '<path d="M14.3 9l2.6-3.700h5.600V9zM24.5 9V5.300h2.500c.6 0 1 .3 1.3.8L30 9z" fill="' + SC_GLASS + '"/>' + scLights() + scWheel(11, 16.6) + scWheel(33, 16.6);
},
suv: function (c) {
return '<path d="M2 16.400v-4.500c0-1.2.8-2.1 2-2.400L9 8.500l2.5-4c.6-1 1.5-1.4 2.6-1.400h17.500c1.3 0 2.2.6 2.7 1.600L36 9l3.8.8c1.5.3 2.2 1.3 2.2 2.700v3.900z" fill="' + c + '"/>'
+ '<path d="M12.2 8.500l2-3.200h6.300v3.200zM22.5 8.500V5.300h6.800l2.2 3.200z" fill="' + SC_GLASS + '"/>' + scLights() + scWheel(11, 16.8, 3.6) + scWheel(33, 16.8, 3.6);
},
taxi: function () {
return SC_FIGS.car('#F2C230') + '<rect x="17" y="1.6" width="7" height="2.4" rx="1" fill="#2B2F36"/><rect x="19" y="2.2" width="3" height="1.2" fill="#F2C230"/>'
+ '<path d="M5 12.800h32" stroke="#2B2F36" stroke-width=".9" stroke-dasharray="2 2"/>';
},
van: function (c) {
return '<path d="M2 16.400v-5c0-1 .6-1.8 1.6-2.100L9 8l2.6-3.400c.5-.7 1.2-1 2-1H38c1.2 0 2 .8 2 2v10.800z" fill="' + c + '"/>'
+ '<path d="M10.2 8l2.2-2.900H17V8zM19 8V5.100h6V8z" fill="' + SC_GLASS + '"/><rect x="1.6" y="11.2" width="2.6" height="2.2" rx="1" fill="#FFE27A"/>'
+ '<path d="M2 12.500h38" stroke="rgba(0,0,0,.18)" stroke-width="1"/>' + scWheel(11, 16.8) + scWheel(32, 16.8);
},
bus: function (c) {
var w = '';
for (var i = 0; i < 6; i++) w += '<rect x="' + (8 + i * 5.4) + '" y="5.2" width="4" height="4.4" rx=".8" fill="' + SC_GLASS + '"/>';
return '<rect x="1.5" y="2.8" width="41" height="13.8" rx="3" fill="' + c + '"/><rect x="2.8" y="5.2" width="3.6" height="7" rx=".8" fill="' + SC_GLASS + '"/>' + w
+ '<rect x="1.5" y="12.4" width="41" height="1.4" fill="rgba(255,255,255,.55)"/><rect x="1.6" y="13" width="1.8" height="1.8" rx=".8" fill="#FFE27A"/>' + scWheel(10, 16.8) + scWheel(34, 16.8);
},
truck: function (c) {
return '<path d="M2 16.400V9.800c0-.8.4-1.4 1.1-1.700L6.5 6.600c.5-.2 1-.3 1.5-.3H14v10.100z" fill="' + c + '"/><path d="M4.8 9.200l2-1.800H12V9.200z" fill="' + SC_GLASS + '"/>'
+ '<rect x="15" y="2.8" width="27" height="13.6" rx="1.4" fill="#F4F6F8" stroke="rgba(0,0,0,.18)" stroke-width=".8"/><rect x="15" y="12.8" width="27" height="1.8" fill="' + c + '"/>'
+ '<rect x="1.6" y="12" width="2.2" height="2" rx="1" fill="#FFE27A"/>' + scWheel(8, 17, 3.2) + scWheel(26, 17, 3.2) + scWheel(36, 17, 3.2);
},
bike: function (c) {
return '<g fill="none" stroke="#2B2F36" stroke-width="1.600" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="14.500" r="4.800"/><circle cx="35" cy="14.500" r="4.800"/>'
+ '<path d="M9 14.500L15 8h13l-7 6.500M35 14.500L28 8M15 8l-2-2.500h-3M28 8h2.500"/></g>'
+ '<circle cx="24" cy="2.800" r="2.200" fill="#E5B28C"/><path d="M24.500 5.500L28 8M24.500 6l-11 .2M28 8l-4 4-3 2.500" fill="none" stroke="' + c + '" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>';
},
moto: function (c) {
return '<g fill="none" stroke="#2B2F36" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="15" r="4.2"/><circle cx="36" cy="15" r="4.2"/></g>'
+ '<path d="M8 15l7-5h6.500l4-4.500h4.500l2.8 4-3.5 5.500H20.500z" fill="' + c + '" stroke="#2B2F36" stroke-width="1" stroke-linejoin="round"/><path d="M15 7.500h5l2 2.5" fill="none" stroke="#2B2F36" stroke-width="1.8" stroke-linecap="round"/>'
+ '<circle cx="23" cy="2.6" r="2.2" fill="#E5B28C"/><path d="M23 5l-1.5 4.5 4.5 1" fill="none" stroke="#2B2F36" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'
+ '<rect x="2.2" y="9.5" width="2.4" height="1.8" rx=".9" fill="#FFE27A"/>';
},
scooter: function (c) {
return '<g fill="none" stroke="#2B2F36" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="17.500" r="2.600"/><circle cx="35" cy="17.500" r="2.600"/>'
+ '<path d="M9 17.500L11 5.500H7.500M11 15h24"/></g><path d="M14 14.600h18" stroke="' + c + '" stroke-width="2.600" stroke-linecap="round"/>'
+ '<circle cx="24" cy="2.800" r="2.200" fill="#E5B28C"/><path d="M24 5.500V11l-3.200 3.400M24 11l3.200 3.400M24 6.500l-12.500-1" fill="none" stroke="#2B2F36" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>';
},
vespa: function (c) {
return '<path d="M10 16.500L9 8.500h3.500L14 14h8l1-2h11c2.200 0 3.400 1.100 3.400 2.800v1.700z" fill="' + c + '"/>'
+ '<g fill="none" stroke="#2B2F36" stroke-width="1.800"><circle cx="9" cy="16.500" r="3.200"/><circle cx="33" cy="16.500" r="3.200"/></g><path d="M7.500 5.500h5M10.500 6l.6 2.500" stroke="#2B2F36" stroke-width="1.800" stroke-linecap="round"/>'
+ '<circle cx="25" cy="2.800" r="2.200" fill="#E5B28C"/><path d="M25 5.500L27 11l-5.500 3M25 6.500l-13-.5" fill="none" stroke="#2B2F36" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/>';
},

plane: function () {
return '<path d="M2 11.500c0-1.8 1.8-3 4-3h24c4 0 9.5 1.2 11.2 3 .5.6.2 1.4-.6 1.700L30 15H6c-2.2 0-4-1.6-4-3.500z" fill="#F4F6F8" stroke="rgba(0,0,0,.25)" stroke-width=".8"/>'
+ '<path d="M19 9L12 1.600h4.200l9 7.400zM19 14.800l-7 7.600h4.200l9-7.600z" fill="#D8DEE5" stroke="rgba(0,0,0,.2)" stroke-width=".7"/><path d="M2 9.500L.6 4h3.600L8 8.600z" fill="#3B7EA1"/>'
+ '<path d="M31 9.800h6M24 9.800h3" stroke="#3B7EA1" stroke-width="1.6" stroke-linecap="round"/>';
}
};
function scFig(kind, n) {
var f = SC_FIGS[kind];
if (!f) return '';
var c = SC_COLORS[((n || 0) % SC_COLORS.length + SC_COLORS.length) % SC_COLORS.length];
return '<svg class="sc-fig sc-' + kind + '" viewBox="0 0 44 22" aria-hidden="true" focusable="false">' + f(c) + '</svg>';
}


var SC_PET_COLORS = {
dog: ['#C99A6B', '#8A5A3C', '#E8D3B0', '#5A5A5A'], cat: ['#F2A65A', '#8A929C', '#3A3A3A', '#E9E2D6'],
rabbit: ['#EFE6D8', '#B9A58C', '#8A929C'], hamster: ['#E6B87D', '#EFE6D8', '#8A6B4A'], bird: ['#3B7EA1', '#D64545', '#D9A21B'],
horse: ['#A8774C', '#5A3A24', '#E9E2D6'], turtle: ['#58B368', '#7A9A4A'], butterfly: ['#E07A3D', '#8E6BBF', '#3B7EA1'],
owl: ['#A8774C'], flybird: ['#3B7EA1', '#D64545']
};
var SC_PETS = {
dog: function (c) {
return '<path d="M25 9.500c2.200-2.200 3.200-4.200 2.600-6" fill="none" stroke="' + c + '" stroke-width="2.600" stroke-linecap="round"/>'
+ '<rect x="9" y="8" width="16" height="8" rx="4" fill="' + c + '"/><rect x="10.500" y="14" width="2.600" height="6" rx="1.100" fill="' + c + '"/><rect x="21" y="14" width="2.600" height="6" rx="1.100" fill="' + c + '"/>'
+ '<circle cx="7.500" cy="8" r="4.600" fill="' + c + '"/><ellipse cx="3.600" cy="9.600" rx="2.800" ry="2.200" fill="rgba(255,255,255,.35)"/><circle cx="1.700" cy="9" r="1" fill="#2B2F36"/>'
+ '<path d="M9 4.600c2.400-.2 3.600 2.600 2.800 5-1.600-.2-2.800-1.800-2.800-5z" fill="rgba(0,0,0,.28)"/><circle cx="5.600" cy="7.200" r=".9" fill="#2B2F36"/>';
},
cat: function (c) {
return '<path d="M25 11c3.200-.4 4.200-3.400 2.800-6" fill="none" stroke="' + c + '" stroke-width="2.400" stroke-linecap="round"/>'
+ '<rect x="9" y="9" width="16" height="7.500" rx="3.800" fill="' + c + '"/><rect x="10.500" y="14" width="2.400" height="6" rx="1.100" fill="' + c + '"/><rect x="21" y="14" width="2.400" height="6" rx="1.100" fill="' + c + '"/>'
+ '<path d="M2.500 3.200l2.800 2.400h4.400l2.800-2.400 .4 6.400c0 3-2.400 5-5.400 5s-5.400-2-5.400-5z" fill="' + c + '"/>'
+ '<circle cx="5" cy="9" r=".9" fill="#2B2F36"/><circle cx="9.500" cy="9" r=".9" fill="#2B2F36"/><path d="M6.600 10.800h1.800l-.9 1z" fill="#E5534B"/>'
+ '<path d="M1.200 10.500l3 .6M1.200 12.500l3-.4M12.800 10.500l-3 .6M12.800 12.500l-3-.4" stroke="rgba(0,0,0,.35)" stroke-width=".6" fill="none"/>';
},
rabbit: function (c) {
return '<circle cx="26" cy="13.500" r="2.800" fill="#fff"/><ellipse cx="17" cy="13.500" rx="9.500" ry="6" fill="' + c + '"/><rect x="20" y="16" width="3" height="5" rx="1.400" fill="' + c + '"/>'
+ '<ellipse cx="6.800" cy="2.600" rx="1.600" ry="4.600" transform="rotate(-12 6.800 2.600)" fill="' + c + '"/><ellipse cx="11" cy="2.800" rx="1.600" ry="4.600" transform="rotate(10 11 2.800)" fill="' + c + '"/>'
+ '<circle cx="8" cy="10.800" r="4.200" fill="' + c + '"/><circle cx="6.300" cy="10" r=".9" fill="#2B2F36"/><circle cx="3.900" cy="11.600" r=".9" fill="#E5534B"/>';
},
hamster: function (c) {
return '<ellipse cx="14" cy="14" rx="10" ry="6.800" fill="' + c + '"/><ellipse cx="9" cy="15" rx="5" ry="4" fill="rgba(255,255,255,.4)"/>'
+ '<circle cx="5.200" cy="7.400" r="2.100" fill="' + c + '"/><circle cx="10.800" cy="7.200" r="2.100" fill="' + c + '"/><circle cx="8" cy="11" r="4.800" fill="' + c + '"/>'
+ '<circle cx="6" cy="10.400" r=".9" fill="#2B2F36"/><circle cx="3.600" cy="12" r=".9" fill="#E5534B"/><rect x="9" y="18.500" width="3" height="2.500" rx="1.200" fill="' + c + '"/><rect x="18" y="18.500" width="3" height="2.500" rx="1.200" fill="' + c + '"/>';
},
bird: function (c) {
return '<path d="M26 11l3.400 2.600-4 .6z" fill="' + c + '"/><ellipse cx="17" cy="11" rx="8.500" ry="5.600" fill="' + c + '"/><path d="M13 11c2 3.200 6 3.200 8 .2" fill="rgba(255,255,255,.35)"/>'
+ '<circle cx="8.500" cy="7" r="3.800" fill="' + c + '"/><path d="M1.600 7.200l3.200-1.400v2.800z" fill="#F2B138"/><circle cx="7.800" cy="6.400" r=".9" fill="#2B2F36"/>'
+ '<path d="M14 16.500v3.600M19 16.500v3.600" stroke="#8A6B4A" stroke-width="1.300" stroke-linecap="round"/>';
},
horse: function (c) {
return '<path d="M26 8c3.200 1.400 3.600 6 1.600 10" fill="none" stroke="#3A2A1C" stroke-width="2.600" stroke-linecap="round"/>'
+ '<rect x="9" y="7" width="17" height="8" rx="4" fill="' + c + '"/><rect x="10" y="13" width="2.400" height="8" rx="1.100" fill="' + c + '"/><rect x="14" y="13" width="2.400" height="8" rx="1.100" fill="' + c + '"/><rect x="20" y="13" width="2.400" height="8" rx="1.100" fill="' + c + '"/><rect x="23.500" y="13" width="2.400" height="8" rx="1.100" fill="' + c + '"/>'
+ '<path d="M10 9L7.500 3.200 4.800 4.400 1.800 8.400c-.6 1.200.2 2.400 1.400 2.400l3.200-.4L10 13z" fill="' + c + '"/><path d="M7.500 3.200L10 9" stroke="#3A2A1C" stroke-width="2" stroke-linecap="round"/><circle cx="4.800" cy="6.200" r=".8" fill="#2B2F36"/>';
},
turtle: function (c) {
return '<path d="M5 15c0-5 4-8.500 9.500-8.500S24 10 24 15z" fill="' + c + '"/><path d="M10 15V8M15 15V6.800M19.500 15V8.200M6 11.500h17" stroke="rgba(0,0,0,.22)" stroke-width="1" fill="none"/>'
+ '<path d="M4.800 11.200c-2 .2-3 2.200-2.600 4l2.700.5z" fill="#9CC77A"/><circle cx="3.400" cy="12.400" r=".7" fill="#2B2F36"/><rect x="8" y="14.500" width="3.400" height="4" rx="1.500" fill="#9CC77A"/><rect x="19" y="14.500" width="3.400" height="4" rx="1.500" fill="#9CC77A"/>';
},
butterfly: function (c) {
return '<path d="M12 11C8 2 1 3 2.500 9.500 3.300 13 8.500 13 12 11zM12 11c4-9 11-8 9.500-1.500C20.700 13 15.500 13 12 11zM12 11c-3 1-7 3-6 7 1 2.600 5 1.600 6-7zM12 11c3 1 7 3 6 7-1 2.600-5 1.600-6-7z" fill="' + c + '"/>'
+ '<rect x="11.200" y="6" width="1.600" height="12" rx=".8" fill="#2B2F36"/><circle cx="8.500" cy="7.500" r="1.300" fill="rgba(255,255,255,.55)"/><circle cx="15.500" cy="7.500" r="1.300" fill="rgba(255,255,255,.55)"/>';
},
owl: function (c) {
return '<path d="M5 4l3 2.600h8L19 4v10c0 5-3 8-7 8s-7-3-7-8z" fill="' + c + '"/><circle cx="8.700" cy="10" r="3.200" fill="#fff"/><circle cx="15.300" cy="10" r="3.200" fill="#fff"/>'
+ '<circle cx="8.700" cy="10" r="1.300" fill="#2B2F36"/><circle cx="15.300" cy="10" r="1.300" fill="#2B2F36"/><path d="M10.800 12.400h2.400L12 14.400z" fill="#F2B138"/><path d="M8 17c1.600 1.800 6.400 1.800 8 0" stroke="rgba(255,255,255,.4)" fill="none"/>';
},
flybird: function (c) {
return '<path d="M1 8c4 0 8 1.600 11 6 3-4.400 7-6 11-6-3 1-5 4.200-8 8.500-1.200 1.600-2 1.600-3 1.600s-1.800 0-3-1.600C6 12.200 4 9 1 8z" fill="' + c + '"/><circle cx="12" cy="13" r="1" fill="#2B2F36"/>';
}
};
function scPet(kind, n) {
var f = SC_PETS[kind], cols = SC_PET_COLORS[kind];
if (!f) return '';
var c = cols[((n || 0) % cols.length + cols.length) % cols.length];
var w = kind === 'butterfly' || kind === 'owl' || kind === 'flybird' ? '0 0 24 24' : '0 0 30 22';
return '<svg class="sc-fig sc-pet sc-' + kind + '" viewBox="' + w + '" aria-hidden="true" focusable="false">' + f(c) + '</svg>';
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('scenes');

;
/* js/banner.js */


function pnNight() {
try { if (typeof fzSceneIsNight === 'function') return !!fzSceneIsNight(); } catch (e) {   }
const h = new Date().getHours();
return h >= 20 || h < 6;
}

function pnIco(name, size, pos, extra) {
if (typeof wxIcon !== 'function') return '';
const rot = extra && extra.rot ? `;--r:${extra.rot}deg` : '';
const op = extra && extra.op != null ? `;opacity:${extra.op}` : '';
return `<span class="pn-ico${size <= 30 ? ' sm' : ''}" style="--s:${size}px;${pos}${rot}${op}">${wxIcon(name)}</span>`;
}

function pnStrokes(n, y, h, seed) {
let d = '';
for (let i = 0; i < n; i++) {
const x = Math.round((i + 0.5) * 400 / n + ((i * seed) % 7) - 3);
const hh = h - ((i * seed) % 5) * 2;
d += `M${x} ${y} l${(i % 2 ? 2 : -2)} -${hh}`;
}
return d;
}
const PN_WAVE = 'M0 10 Q25 2 50 10 T100 10 T150 10 T200 10 V40 H0Z';
 

function pnHealthBandHtml(level, color) {
const night = pnNight();
const lv = Math.max(0, Math.min(1, Number(level) || 0));
const water = Math.round(10 + lv * 28); 
return `<div class="fam-band pn-band pn-health${night ? ' is-night' : ''}" style="--fz:${famAttr(color || 'var(--c-pine)')}" aria-hidden="true">
      <i class="pn-blob b1 hs-anim"></i><i class="pn-blob b2 hs-anim"></i><i class="pn-dots"></i>
      <svg class="pn-ecg" viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M0 22 H86 L94 22 L101 9 L109 33 L117 5 L125 26 L131 22 H300"/></svg>
      ${pnIco('heart', 108, 'right:10px;bottom:-22px', { rot: -8 })}
      ${pnIco('drop', 26, 'right:132px;top:12px', { rot: 12 })}
      ${pnIco('pill', 26, 'right:92px;top:46px', { rot: 0 })}
      <div class="pn-water" style="height:${water}px">
        <svg class="pn-wave back hs-anim" viewBox="0 0 200 40" preserveAspectRatio="none"><path d="${PN_WAVE}"/></svg>
        <svg class="pn-wave front hs-anim" viewBox="0 0 200 40" preserveAspectRatio="none"><path d="${PN_WAVE}"/></svg>
      </div>
    </div>`;
}
 

const PN_PET = {
dog: {
icon: 'dog', tint: '#7FB69A',
art: () => '<path class="dash" d="M8 72 C70 28 130 92 210 52 S330 40 396 20"/>',
extra: () => pnIco('paw', 20, 'left:9%;top:44px', { rot: -24, op: 0.3 }) + pnIco('paw', 20, 'left:21%;top:24px', { rot: -10, op: 0.26 })
+ pnIco('paw', 20, 'left:33%;top:50px', { rot: -22, op: 0.22 }) + pnIco('paw', 20, 'left:45%;top:28px', { rot: -8, op: 0.18 }),
},
cat: {
icon: 'cat', tint: '#A99BD6',
art: () => '<circle cx="262" cy="58" r="15"/><path d="M251 49c10 2 19 8 23 18M249 58c12 0 21 4 26 10M253 68c7-1 14-5 18-11"/>'
+ '<path d="M247 63C214 82 196 42 160 62S96 80 60 54" stroke-dasharray="2 6" stroke-linecap="round"/>'
+ '<path d="M20 30l34 6M20 42l36 0M20 54l34-6" opacity=".7"/>',
extra: () => '',
},
rabbit: {
icon: 'rabbit', tint: '#8FC4A0',
art: () => '<path d="M0 82 Q60 58 130 74 T270 68 T400 76"/><path d="M0 92 Q80 72 160 86 T330 82 T400 88" opacity=".7"/>',
extra: () => pnIco('leaf', 22, 'left:12%;top:36px', { rot: 20, op: 0.3 }) + pnIco('leaf', 18, 'left:24%;top:22px', { rot: -30, op: 0.24 })
+ pnIco('leaf', 20, 'left:38%;top:42px', { rot: 50, op: 0.22 }),
},
guinea_pig: {
icon: 'hamster', tint: '#E3B27A',
art: () => '<circle cx="258" cy="46" r="30"/><circle cx="258" cy="46" r="4"/><path d="M258 16v60M228 46h60M237 25l42 42M279 25l-42 42"/>',
extra: () => '<span class="pn-seed" style="left:14%;top:50px"></span><span class="pn-seed" style="left:19%;top:32px"></span><span class="pn-seed" style="left:27%;top:56px"></span>',
},
hamster: {
icon: 'hamster', tint: '#E3B27A',
art: () => '<circle cx="258" cy="46" r="30"/><circle cx="258" cy="46" r="4"/><path d="M258 16v60M228 46h60M237 25l42 42M279 25l-42 42"/>',
extra: () => '<span class="pn-seed" style="left:14%;top:50px"></span><span class="pn-seed" style="left:19%;top:32px"></span><span class="pn-seed" style="left:27%;top:56px"></span>',
},
bird: {
icon: 'bird', tint: '#7DC0D6',
art: () => '<path d="M150 74C210 62 280 78 400 56"/><path d="M60 30q10-9 20 0M50 20q16-15 36 0"/>',
extra: () => pnIco('leaf', 20, 'left:42%;top:52px', { rot: 40, op: 0.28 }) + pnIco('leaf', 18, 'left:56%;top:50px', { rot: -25, op: 0.24 }),
},
fish: {
icon: 'fish', tint: '#6FC3D4',
art: () => '<circle cx="190" cy="62" r="5"/><circle cx="204" cy="40" r="3"/><circle cx="184" cy="22" r="2.5"/><circle cx="320" cy="28" r="6"/><circle cx="336" cy="56" r="3.5"/><circle cx="110" cy="34" r="4"/>'
+ '<path d="M0 78q15-10 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0" opacity=".8"/>',
extra: () => '',
},
reptile: {
icon: 'turtle', tint: '#9AC86A',
art: () => '', 
extra: () => '',
},
horse: {
icon: 'horse', tint: '#D2A06A',
art: () => '<path d="M268 80V52a24 24 0 0 1 48 0V80h-10V52a14 14 0 0 0-28 0V80z"/><circle cx="276" cy="50" r="1.6"/><circle cx="280" cy="38" r="1.6"/><circle cx="308" cy="38" r="1.6"/><circle cx="312" cy="50" r="1.6"/>'
+ `<path d="${pnStrokes(34, 92, 14, 3)}" opacity=".8"/>`,
extra: () => '',
},
other: {
icon: 'paw', tint: '#8FB8C9',
art: () => '<path class="dash" d="M8 72 C70 28 130 92 210 52 S330 40 396 20"/>',
extra: () => pnIco('paw', 20, 'left:12%;top:40px', { rot: -20, op: 0.28 }) + pnIco('paw', 20, 'left:28%;top:24px', { rot: -8, op: 0.22 })
+ pnIco('paw', 20, 'left:44%;top:46px', { rot: -22, op: 0.18 }),
},
};

function pnReptileKind() {
return '<defs><pattern id="pnScale" width="28" height="48.5" patternUnits="userSpaceOnUse" patternTransform="scale(.75)">'
+ '<path d="M14 0L28 8V24L14 32L0 24V8Z M14 32V48.5M0 24L-14 32M28 24L42 32"/></pattern>'
+ '<linearGradient id="pnScaleFade" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#fff" stop-opacity=".9"/></linearGradient>'
+ '<mask id="pnScaleMask"><rect width="400" height="92" fill="url(#pnScaleFade)"/></mask></defs>'
+ '<rect width="400" height="92" fill="url(#pnScale)" stroke="none" style="stroke:none" mask="url(#pnScaleMask)" class="pn-scale"/>';
}

function pnPetBandHtml(species, color) {
const def = PN_PET[species] || PN_PET.other;
const kind = species === 'reptile' ? pnReptileKind() : def.art();
return `<div class="fam-band pn-band pn-pet pn-sp-${famAttr(PN_PET[species] ? species : 'other')}" style="--fz:${famAttr(color || '#B5651D')};--pn-tint:${def.tint}" aria-hidden="true">
      <i class="pn-blob b1 hs-anim"></i><i class="pn-blob b2 hs-anim"></i><i class="pn-dots"></i>
      <svg class="pn-art" viewBox="0 0 400 92" preserveAspectRatio="xMidYMid slice">${kind}</svg>
      ${def.extra()}
      ${pnIco(def.icon, 112, 'right:8px;bottom:-26px', { rot: species === 'fish' ? 0 : -6 })}
    </div>`;
}

function pnPetsBandHtml(list) {
const species = [...new Set((list || []).map(p => (PN_PET[p.species] ? p.species : 'other')))];
const icons = species.map(s => PN_PET[s].icon).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
if (!icons.length) icons.push('paw');
const spots = [['right:8px;bottom:-24px', 108, -6], ['right:112px;bottom:-14px', 74, 8], ['right:182px;bottom:-8px', 52, -4]];
const marks = icons.map((ic, i) => pnIco(ic, spots[i][1], spots[i][0], { rot: spots[i][2], op: i === 0 ? 0.3 : 0.22 })).join('');
return `<div class="fam-band pn-band pn-pet pn-pets" style="--fz:var(--c-pine);--pn-tint:#7FB69A" aria-hidden="true">
      <i class="pn-blob b1 hs-anim"></i><i class="pn-blob b2 hs-anim"></i><i class="pn-dots"></i>
      <svg class="pn-art" viewBox="0 0 400 92" preserveAspectRatio="xMidYMid slice"><path class="dash" d="M8 74 C70 30 130 94 210 54 S330 42 396 22"/></svg>
      ${pnIco('paw', 18, 'left:8%;top:48px', { rot: -24, op: 0.3 })}${pnIco('paw', 18, 'left:19%;top:28px', { rot: -10, op: 0.24 })}${pnIco('paw', 18, 'left:30%;top:52px', { rot: -22, op: 0.2 })}
      ${marks}
    </div>`;
}


function pnClassicSky(night) {
return night
? [[8, 12], [22, 30], [35, 8], [48, 22], [62, 14], [74, 36], [86, 10], [93, 26]].map(([x, y], i) => `<span class="hs-star${i % 3 === 0 ? ' tw hs-anim' : ''}" style="left:${x}%;top:${y}px;animation-delay:-${i * 0.7}s"></span>`).join('') + '<span class="hs-moon"></span>'
: '<span class="hs-sun"></span><div class="hs-cloud hs-anim"><i></i></div><div class="hs-cloud c2 hs-anim"><i></i></div>';
}
function pnClassicHealthHtml(level, color) {
const night = pnNight();
const lv = Math.max(0, Math.min(1, Number(level) || 0));
const water = Math.round(16 + lv * 34); 
const floats = [['💊', 18, 0], ['🍎', 38, 2.4], ['🧼', 58, 4.8], ['🍃', 76, 1.2]].map(([e, x, d]) => `<span class="bwc-float hs-anim" style="left:${x}%;animation-delay:-${d}s">${e}</span>`).join('');
const bubbles = [12, 27, 44, 63, 81].map((x, i) => `<i class="bwc-bubble hs-anim" style="left:${x}%;animation-delay:-${i * 0.9}s"></i>`).join('');
return `<div class="fam-band hs-scene bwc-health${night ? ' is-night' : ''}" style="--fz:${famAttr(color || 'var(--c-pine)')}" aria-hidden="true">
      ${pnClassicSky(night)}
      <svg class="bwc-ecg" viewBox="0 0 300 40" preserveAspectRatio="none"><path d="M0 22 H96 L104 22 L111 9 L119 33 L127 5 L135 26 L141 22 H300"/></svg>
      <span class="bwc-heart hs-anim">❤️</span>
      ${floats}
      <div class="bwc-water" style="height:${water}px">
        <svg class="bwc-wave back hs-anim" viewBox="0 0 200 40" preserveAspectRatio="none"><path d="${PN_WAVE}"/></svg>
        <svg class="bwc-wave front hs-anim" viewBox="0 0 200 40" preserveAspectRatio="none"><path d="${PN_WAVE}"/></svg>
        ${bubbles}
      </div>
    </div>`;
}

const PN_CLASSIC_PET = { dog: 'dog', cat: 'cat', rabbit: 'rabbit', guinea_pig: 'hamster', hamster: 'hamster', bird: 'bird', fish: 'butterfly', reptile: 'turtle', horse: 'horse', other: 'dog' };
function pnClassicPetsHtml(list) {
const night = pnNight();
const kinds = (list || []).map(p => PN_CLASSIC_PET[p && p.species] || 'dog');
if (!kinds.length) kinds.push('dog', 'cat');
const walkers = kinds.slice(0, 5).map((k, i) => {
const air = k === 'bird' || k === 'butterfly';
const dur = 14 + (i * 5) % 9;
return `<div class="hs-mover bwc-pet${air ? ' air' : ''}${i % 2 ? ' ltr' : ''} hs-anim" style="animation-duration:${dur}s;animation-delay:-${i * 4.3}s"><span>${typeof scPet === 'function' ? scPet(k, i) : ''}</span></div>`;
}).join('');
let fence = '';
for (let x = 6; x <= 394; x += 12) fence += `<path d="M${x} 80 V66 l2.5 -3 l2.5 3 V80"/>`;
return `<div class="fz-hero-band hs-scene bwc-meadow${night ? ' is-night' : ''}" aria-hidden="true">
      ${pnClassicSky(night)}
      <svg class="bwc-field" viewBox="0 0 400 92" preserveAspectRatio="none">
        <path class="far" d="M0 70 Q70 54 150 64 T300 60 T400 62 V92 H0Z"/>
        <g class="fence">${fence}<rect x="0" y="68" width="400" height="2.2"/><rect x="0" y="74" width="400" height="2.2"/></g>
        <path class="near" d="M0 80 Q90 74 200 79 T400 78 V92 H0Z"/>
      </svg>
      ${walkers}
    </div>`;
}
function pnClassicPetHtml(species) {
return pnClassicPetsHtml([{ species: species }, { species: species }]);
}


function fzSceneIsNight() {
const now = new Date();
const hm = now.getHours() * 60 + now.getMinutes();
try {
const d0 = weatherDaily && Array.isArray(weatherDaily.days) ? weatherDaily.days.find(d => d.date === isoDate(now)) : null;
const t = s => /^\d{2}:\d{2}$/.test(s || '') ? Number(s.slice(0, 2)) * 60 + Number(s.slice(3)) : null;
if (d0 && t(d0.sunrise) != null && t(d0.sunset) != null) return hm < t(d0.sunrise) - 15 || hm > t(d0.sunset) + 25;
} catch (e) {   }
return hm >= 20 * 60 || hm < 6 * 60;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('banner');

;
/* js/bannerpicker.js */


const BW_LS = 'pinn.banner';
const BW_LS_IMG = 'pinn.banner.images';
const BW_KEY_RE = /^[a-z]{2,20}(:[A-Za-z0-9_-]{1,40})?$/;
const BW_MAX_PX = 1600;
const BW_MAX_CHARS = 600000;
let bwList = null; 
let bwImages = {}; 
let bwSlots = {}; 
let bwLoading = null;
let bwLoadedAt = 0;
function bwRead(name) { try { return JSON.parse(localStorage.getItem(name) || 'null'); } catch (e) { return null; } }
function bwWrite(name, v) { try { localStorage.setItem(name, JSON.stringify(v)); return true; } catch (e) { return false; } }
function bwOwner() {
try { return pb && pb.authStore && (pb.authStore.record || pb.authStore.model) ? String((pb.authStore.record || pb.authStore.model).family || '') : ''; } catch (e) { return ''; }
}
function bwEsc(s) { return typeof escapeHtml === 'function' ? escapeHtml(s) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function bwEnsureList() {
if (bwList) return bwList;
const c = bwRead(BW_LS);
bwList = c && c.f === bwOwner() && c.list && typeof c.list === 'object' ? c.list : {};

Object.keys(bwList).forEach(k => {
const it = bwList[k];
if (it && it.kind === 'klassisch') it.kind = 'classic';
else if (it && it.kind === 'bild') it.kind = 'image';
});
const imgs = bwRead(BW_LS_IMG);
if (imgs && imgs.f === bwOwner() && imgs.list) {
Object.keys(imgs.list).forEach(k => {
const it = imgs.list[k];
if (it && it.image && bwList[k] && bwList[k].revision === it.revision) bwSetImage(k, it.revision, it.image);
});
}
return bwList;
}
function bwDataToUrl(data) {
try {
const m = /^data:([^;]+);base64,(.*)$/.exec(data || '');
if (!m) return '';
const bin = atob(m[2]);
const arr = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
return URL.createObjectURL(new Blob([arr], { type: m[1] }));
} catch (e) { return data || ''; }
}
function bwSetImage(key, revision, data) {
const old = bwImages[key];
if (old && old.url && old.url.indexOf('blob:') === 0) { try { URL.revokeObjectURL(old.url); } catch (e) {   } }
bwImages[key] = { revision: revision, url: bwDataToUrl(data), data: data };
}

function bwSaveImages() {
const list = {};
Object.keys(bwImages).forEach(k => { if (bwImages[k].data) list[k] = { revision: bwImages[k].revision, image: bwImages[k].data }; });
if (bwWrite(BW_LS_IMG, { f: bwOwner(), list: list })) return;

const keys = Object.keys(list).sort((a, b) => String(list[b].revision).localeCompare(String(list[a].revision)));
while (keys.length) {
delete list[keys.pop()];
if (bwWrite(BW_LS_IMG, { f: bwOwner(), list: list })) return;
}
try { localStorage.removeItem(BW_LS_IMG); } catch (e) {   }
}

async function bwLoad(force) {
if (bwLoading) return bwLoading;
if (!force && Date.now() - bwLoadedAt < 60000) return;
if (typeof apiFetch !== 'function' || !pb || !pb.authStore || !pb.authStore.token) return;
bwLoading = (async () => {
try {
const res = await apiFetch('/api/pinn/banner');
if (!res.ok) return;
const data = await res.json();
const next = {};
(Array.isArray(data.banner) ? data.banner : []).forEach(b => {
if (b && BW_KEY_RE.test(b.key || '') && (b.kind === 'classic' || b.kind === 'image')) next[b.key] = { kind: b.kind, pos: Number(b.pos), revision: String(b.revision || ''), image: !!b.image };
});
bwEnsureList();
const changed = JSON.stringify(next) !== JSON.stringify(bwList);
bwList = next;
bwWrite(BW_LS, { f: bwOwner(), list: next });
let imgChanged = false;
for (const k of Object.keys(next)) {
if (next[k].kind !== 'image' || (bwImages[k] && bwImages[k].revision === next[k].revision)) continue;
try {
const r = await apiFetch('/api/pinn/banner/image?key=' + encodeURIComponent(k));
if (!r.ok) continue;
const d = await r.json();
if (d && d.image) { bwSetImage(k, String(d.revision || next[k].revision), d.image); imgChanged = true; }
} catch (e) {   }
}
Object.keys(bwImages).forEach(k => { if (!next[k] || next[k].kind !== 'image') { delete bwImages[k]; imgChanged = true; } });
if (imgChanged) bwSaveImages();
bwLoadedAt = Date.now();
if (changed || imgChanged) bwRefreshSlots();
} catch (e) {   } finally { bwLoading = null; }
})();
return bwLoading;
}

function bwCanEdit() {
try {
if (typeof isCurrentUserGuest === 'function' && isCurrentUserGuest()) return false;
if (typeof childLockActive === 'function' && childLockActive()) return false;
} catch (e) { return false; }
return true;
}

function bwChoice(key) {
const c = bwEnsureList()[key];
if (!c) return { kind: 'standard', pos: 50 };
return { kind: c.kind, pos: isFinite(c.pos) ? Math.max(0, Math.min(100, c.pos)) : 50 };
}
function bwPhotoHtml(url, pos) {
return `<div class="fam-band bw-photo" style="background-image:url('${bwEsc(url)}');background-position:50% ${Number(pos) || 0}%" aria-hidden="true"></div>`;
}
function bwInner(key, slot, choice) {
const c = choice || bwChoice(key);
if (c.kind === 'image' && bwImages[key] && bwImages[key].url) return bwPhotoHtml(bwImages[key].url, c.pos);
if (c.kind === 'classic' && slot.classic) { try { return slot.classic(); } catch (e) {   } }
return slot.std;
}
function bwButtonHtml(key) {
if (!bwCanEdit()) return '';
return `<button type="button" class="bw-edit" data-bw-edit="${bwEsc(key)}" title="${bwEsc(tk('bw.edit'))}" aria-label="${bwEsc(tk('bw.edit'))}">${typeof wxIcon === 'function' ? wxIcon('picture') || '🖼' : '🖼'}</button>`;
}

function bwKey(kind, id) {
const k = String(kind || '').toLowerCase().replace(/[^a-z]/g, '').slice(0, 20);
const i = String(id == null ? '' : id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
return i ? k + ':' + i : k;
}

function bwBand(key, standardHtml, opts) {
if (!BW_KEY_RE.test(key || '')) return standardHtml;
const slot = { std: standardHtml, classic: opts && typeof opts.classic === 'function' ? opts.classic : null };
bwSlots[key] = slot;
setTimeout(() => bwLoad(false), 0);
return `<div class="bw-slot" data-bw-slot="${bwEsc(key)}">${bwInner(key, slot)}${bwButtonHtml(key)}</div>`;
}

function bwRefreshSlots(onlyKey) {
document.querySelectorAll('[data-bw-slot]').forEach(el => {
const key = el.getAttribute('data-bw-slot');
if (onlyKey && key !== onlyKey) return;
const slot = bwSlots[key];
if (!slot) return;
el.innerHTML = bwInner(key, slot) + bwButtonHtml(key);
});
}
 
let bwDlg = null; 
function bwPreviewHtml(kind) {
const d = bwDlg, slot = bwSlots[d.key] || { std: '' };
if (kind === 'image') {
const url = d.data ? d.dataUrl : (bwImages[d.key] && bwImages[d.key].url) || '';
return url ? bwPhotoHtml(url, d.pos) : `<div class="fam-band bw-empty" aria-hidden="true"><span>${typeof wxIcon === 'function' ? wxIcon('picture') || '🖼' : '🖼'}</span></div>`;
}
return bwInner(d.key, slot, { kind: kind, pos: d.pos });
}
function bwDialogHtml() {
const d = bwDlg, slot = bwSlots[d.key] || {};
const opts = [['standard', tk('bw.standard'), tk('bw.standardHint')]];
if (slot.classic) opts.push(['classic', tk('bw.classic'), tk('bw.classicHint')]);
opts.push(['image', tk('bw.photo'), tk('bw.photoHint')]);
const hasPhoto = !!(d.data || (bwImages[d.key] && bwImages[d.key].url));
return `<div class="pa-dialog bw-dialog" role="dialog" aria-modal="true" aria-labelledby="bwTitle">
      <h3 id="bwTitle">${bwEsc(tk('bw.title'))}</h3>
      <div class="pa-dialog-text">${bwEsc(tk('bw.forAll'))}</div>
      <div class="bw-opts">${opts.map(([kind, name, hint]) => `
        <label class="bw-opt${d.kind === kind ? ' on' : ''}">
          <input type="radio" name="bwArt" value="${kind}"${d.kind === kind ? ' checked' : ''}>
          <span class="bw-prev">${bwPreviewHtml(kind)}</span>
          <span class="bw-opt-txt"><b>${bwEsc(name)}</b><span>${bwEsc(hint)}</span></span>
        </label>`).join('')}
      </div>
      <div class="bw-photo-tools${d.kind === 'image' ? '' : ' hidden'}">
        <button type="button" class="pa-btn" data-bw-act="pick">${bwEsc(hasPhoto ? tk('bw.pickOther') : tk('bw.pick'))}</button>
        <label class="bw-pos${hasPhoto ? '' : ' hidden'}"><span>${bwEsc(tk('bw.position'))}</span><input type="range" min="0" max="100" step="1" value="${Number(d.pos) || 0}" data-bw-pos></label>
        <input type="file" accept="image/*" class="hidden" data-bw-file>
      </div>
      <div class="bw-msg text-xs text-red-600${d.msg ? '' : ' hidden'}">${bwEsc(d.msg || '')}</div>
      <div class="pa-dialog-btns">
        <button type="button" class="pa-btn" data-bw-act="cancel">${bwEsc(tk('common.cancel'))}</button>
        <button type="button" class="pa-btn primary" data-bw-act="save"${d.busy ? ' disabled' : ''}>${bwEsc(tk('common.save'))}</button>
      </div>
    </div>`;
}
function bwDraw() {
const wrap = document.getElementById('bwModal');
if (wrap && bwDlg) { wrap.innerHTML = bwDialogHtml(); if (typeof PINN_I18N !== 'undefined' && PINN_I18N.apply) { try { PINN_I18N.apply(wrap); } catch (e) {   } } }
}
function bwOpen(key) {
if (!bwCanEdit() || !bwSlots[key]) return;
const c = bwChoice(key);
bwDlg = { key: key, kind: c.kind === 'classic' && !bwSlots[key].classic ? 'standard' : c.kind, pos: c.pos, data: '', dataUrl: '', msg: '', busy: false };
let wrap = document.getElementById('bwModal');
if (!wrap) {
wrap = document.createElement('div');
wrap.id = 'bwModal';
wrap.className = 'pa-modal fixed inset-0 bw-modal';
document.body.appendChild(wrap);
}
wrap.classList.remove('hidden');
bwDraw();
}
function bwClose() {
const wrap = document.getElementById('bwModal');
if (wrap) wrap.remove();
if (bwDlg && bwDlg.dataUrl && bwDlg.dataUrl.indexOf('blob:') === 0) { try { URL.revokeObjectURL(bwDlg.dataUrl); } catch (e) {   } }
bwDlg = null;
}

function bwShrink(file) {
return new Promise((resolve, reject) => {
const url = URL.createObjectURL(file);
const img = new Image();
img.onload = () => {
const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
URL.revokeObjectURL(url);
if (!w0 || !h0) { reject(new Error(tk('account.dashBg.unreadable'))); return; }
let max = BW_MAX_PX, q = 0.82;
for (let i = 0; i < 8; i++) {
const s = Math.min(1, max / Math.max(w0, h0));
const w = Math.max(1, Math.round(w0 * s)), h = Math.max(1, Math.round(h0 * s));
const cv = document.createElement('canvas');
cv.width = w; cv.height = h;
const ctx = cv.getContext('2d');
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, w, h);
ctx.drawImage(img, 0, 0, w, h);
const data = cv.toDataURL('image/jpeg', q);
cv.width = 0; cv.height = 0;
if (/^data:image\/jpeg;base64,/.test(data) && data.length <= BW_MAX_CHARS) { resolve(data); return; }
if (q > 0.62) q -= 0.1; else max = Math.round(max * 0.8);
}
reject(new Error(tk('account.dashBg.unreadable')));
};
img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(tk('account.dashBg.unreadable'))); };
img.src = url;
});
}
async function bwSave() {
const d = bwDlg;
if (!d || d.busy) return;
if (d.kind === 'image' && !d.data && !(bwImages[d.key] && bwImages[d.key].url)) { d.msg = tk('bw.pickFirst'); bwDraw(); return; }
d.busy = true; d.msg = ''; bwDraw();
const body = { key: d.key, kind: d.kind, pos: d.pos };
if (d.kind === 'image' && d.data) body.image = d.data;
try {
const res = await apiFetch('/api/pinn/banner', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const out = await res.json().catch(() => ({}));
if (!res.ok || !out.success) throw new Error(out.error || tk('bw.saveFailed'));
const b = out.banner || {};
bwEnsureList();
if (b.kind === 'classic' || b.kind === 'image') bwList[d.key] = { kind: b.kind, pos: Number(b.pos), revision: String(b.revision || ''), image: !!b.image };
else delete bwList[d.key];
if (b.kind === 'image' && d.data) bwSetImage(d.key, String(b.revision || ''), d.data);
else if (b.kind === 'image' && bwImages[d.key]) bwImages[d.key].revision = String(b.revision || '');
else delete bwImages[d.key];
bwWrite(BW_LS, { f: bwOwner(), list: bwList });
bwSaveImages();
const key = d.key;
bwClose();
bwRefreshSlots(key);
} catch (e) {
d.busy = false;
d.msg = navigator.onLine === false ? tk('bw.offline') : (e && e.message) || tk('bw.saveFailed');
bwDraw();
}
}
document.addEventListener('click', ev => {
const edit = ev.target.closest && ev.target.closest('[data-bw-edit]');
if (edit) { ev.preventDefault(); ev.stopPropagation(); bwOpen(edit.getAttribute('data-bw-edit')); return; }
if (!bwDlg) return;
const wrap = document.getElementById('bwModal');
if (!wrap || !wrap.contains(ev.target)) return;
if (ev.target === wrap) { bwClose(); return; }
const act = ev.target.closest('[data-bw-act]');
if (!act) return;
const a = act.getAttribute('data-bw-act');
if (a === 'cancel') bwClose();
else if (a === 'save') bwSave();
else if (a === 'pick') { const f = wrap.querySelector('[data-bw-file]'); if (f) f.click(); }
}, true);
document.addEventListener('change', async ev => {
if (!bwDlg || !ev.target.closest || !ev.target.closest('#bwModal')) return;
if (ev.target.name === 'bwArt') { bwDlg.kind = ev.target.value; bwDlg.msg = ''; bwDraw(); return; }
if (ev.target.hasAttribute('data-bw-file')) {
const file = ev.target.files && ev.target.files[0];
if (!file) return;
try {
const data = await bwShrink(file);
if (!bwDlg) return;
if (bwDlg.dataUrl && bwDlg.dataUrl.indexOf('blob:') === 0) { try { URL.revokeObjectURL(bwDlg.dataUrl); } catch (e) {   } }
bwDlg.data = data; bwDlg.dataUrl = bwDataToUrl(data); bwDlg.kind = 'image'; bwDlg.msg = '';
} catch (e) { if (bwDlg) bwDlg.msg = (e && e.message) || tk('account.dashBg.unreadable'); }
bwDraw();
}
});
document.addEventListener('input', ev => {
if (!bwDlg || !ev.target.hasAttribute || !ev.target.hasAttribute('data-bw-pos')) return;
bwDlg.pos = Math.max(0, Math.min(100, Number(ev.target.value) || 0));
const prev = document.querySelector('#bwModal .bw-opt input[value="image"]');
const band = prev && prev.closest('.bw-opt').querySelector('.bw-photo');
if (band) band.style.backgroundPosition = '50% ' + bwDlg.pos + '%';
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && bwDlg) bwClose(); });

(window.PINN_PARTS = window.PINN_PARTS || []).push('bannerpicker');

;
/* js/symbolpicker.js */


var SYMP_PALETTE = [

'🛒', '🧺', '🍎', '🥕', '🍞', '🧀', '🥩', '🥚', '🍕', '🍳', '🥣', '🍦', '🧁', '🍫', '🥤', '☕', '🍺', '🍷', '🍾', '🥫', '🧂', '🧊', '🍽️',

'🏠', '🛋️', '🛏️', '🚪', '🪟', '🛁', '🚽', '🧹', '🧽', '🧼', '🪣', '🫧', '🧻', '💡', '🔌', '🔧', '🔨', '🪜', '🎨', '🧱', '🔥', '❄️', '💧', '🗑️', '♻️', '📦', '🔑', '🧯', '🌡️',

'🌱', '🪴', '🌳', '🎄', '🌸', '🍂', '☀️', '🌧️', '🌈', '🐾',

'🍼', '🧸', '🧩', '🎈', '🎓', '✏️', '📖', '⚽', '🎮', '🎁', '🎂', '🎉', '👕', '👟',

'🩺', '💊', '💉', '🦷', '🩹', '❤️', '👓', '🛁',

'💶', '💳', '👛', '🐷', '🏦', '🧾', '📊', '📈', '⚖️', '🏷️', '🛡️',

'🚗', '🚌', '🚚', '🚲', '🛴', '🏍️', '✈️', '🚆', '🚢', '⛽', '🛞', '🅿️', '🗺️', '🧭', '🧳', '⛺', '🏖️', '⛰️',

'🎬', '🎵', '📷', '🎟️', '🏋️', '🏊', '🎧', '📺', '💻', '📱', '📶', '📡',

'💼', '🗂️', '📄', '📋', '📌', '📎', '✉️', '🏛️', '🪪', '🖨️', '🔖', '📐', '🏫', '🏥', '🏢',

'⭐', '✨', '⚡', '🔒', '🔔', '⏰', '📅', '🎯', '🏆', '⚠️', '🤝'
];

var SYMP_SETS = {
plants: ['🌱', '🪴', '🌿', '🌵', '🌴', '🌳', '🌲', '🌷', '🌻', '🌹', '🌼', '🪻', '🍀', '🍄', '🍅', '🍓', '🥕', '🌽', '🌶️', '🍎', '🍂', '💧', '☀️', '✂️', '🪣'],
vehicles: ['🚗', '🚘', '🚙', '🚕', '🚐', '🛻', '🏎️', '🚌', '🚚', '🚜', '🛖', '🏍️', '🚲', '🚴', '🛴', '✈️', '🚢', '🚆']
};


function sympInput(value, label, opts) {
opts = opts || {};
var v = String(value || '');
return '<span class="symp-wrap shrink-0"><input type="hidden" ' + (opts.id ? 'id="' + opts.id + '" ' : '') + 'data-field="icon" value="' + escapeHtml(v) + '">'
+ '<button type="button" class="symp-btn" data-symp' + (opts.set ? ' data-set="' + opts.set + '"' : '') + ' aria-label="' + escapeHtml(label || '') + '">' + escapeHtml(v || opts.ph || '🏷️') + '</button></span>';
}

function sympSet(input, emoji) {
if (!input) return;
input.value = emoji;
var b = input.nextElementSibling;
if (b && b.hasAttribute('data-symp')) b.textContent = emoji || '🏷️';
}
var sympPop = null;
function sympClose() { if (sympPop) { sympPop.remove(); sympPop = null; } }
function sympOpen(btn) {
sympClose();
var input = btn.previousElementSibling;
if (!input || input.tagName !== 'INPUT') return;
var cur = input.value;
var ov = document.createElement('div');
ov.className = 'symp-ov';

var seen = {};
var grid = (SYMP_SETS[btn.getAttribute('data-set')] || SYMP_PALETTE).filter(function (e) {
var n = SYM_MAP[e.replace(/[\uFE0F\u{1F3FB}-\u{1F3FF}]/gu, '')] || e;
if (seen[n]) return false;
seen[n] = 1;
return true;
}).map(function (e) {
return '<button type="button" class="symp-opt' + (e === cur ? ' on' : '') + '" data-e="' + e + '">' + e + '</button>';
}).join('');
ov.innerHTML = '<div class="symp-sheet" role="dialog" aria-modal="true"><div class="symp-head"><b>' + escapeHtml(tk('household.icon'))
+ '</b><button type="button" class="symp-x" aria-label="' + escapeHtml(tk('common.close')) + '">×</button></div><div class="symp-grid">' + grid + '</div></div>';
ov.addEventListener('click', function (ev) {
var o = ev.target.closest('.symp-opt');
if (o) { sympSet(input, o.getAttribute('data-e')); input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); sympClose(); return; }
if (ev.target === ov || ev.target.closest('.symp-x')) sympClose();
});
document.body.appendChild(ov);
sympPop = ov;
}
document.addEventListener('click', function (ev) {
var b = ev.target.closest && ev.target.closest('[data-symp]');
if (b) { ev.preventDefault(); ev.stopPropagation(); sympOpen(b); }
}, true);
document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') sympClose(); });

(window.PINN_PARTS = window.PINN_PARTS || []).push('symbolpicker');

;
/* js/basics.js */




let weatherData = null; 

function escapeHtml(str) {
return (str == null ? '' : String(str)).replace(/[&<>"'`]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[ch]));
}


function startOfWeek(date) {
const d = new Date(date);
const day = (d.getDay() + 6) % 7;
d.setDate(d.getDate() - day);
d.setHours(0,0,0,0);
return d;
}
function isoDate(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
function fmtDay(d) { return d.toLocaleDateString(PINN_I18N.language.locale, { weekday: 'short' }); }
function fmtWeekLabel(monday, sunday) {
const opts = { day: '2-digit', month: 'short' };
return monday.toLocaleDateString(PINN_I18N.language.locale, opts) + ' – ' + sunday.toLocaleDateString(PINN_I18N.language.locale, { ...opts, year: 'numeric' });
}
function monthGridDays(year, monthIndex) {
const first = new Date(year, monthIndex, 1);
const startOffset = (first.getDay() + 6) % 7;
const gridStart = new Date(year, monthIndex, 1 - startOffset);
return [...Array(42)].map((_, i) => { const d = new Date(gridStart); d.setDate(gridStart.getDate() + i); return d; });
}


function tickClock() {
const now = new Date();
let text = escapeHtml(now.toLocaleDateString(PINN_I18N.language.locale, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + now.toLocaleTimeString(PINN_I18N.language.locale, { hour: '2-digit', minute: '2-digit' }));
const hw = document.getElementById('headerWeather');
const headerWeatherShown = !!(hw && !hw.classList.contains('hidden'));

let wxOff = false;
try { wxOff = overviewHidden.includes('weather'); } catch (e) { wxOff = false; }
if (weatherData && !headerWeatherShown && !wxOff) {
text += ` | ${weatherIconForCode(weatherData.code)} ${escapeHtml(tDeg(weatherData.temp))}`;
if (weatherData.uv !== null) text += ` | UV ${escapeHtml(String(weatherData.uv))}`;
}
document.getElementById('clock').innerHTML = text;
}
tickClock();
setInterval(tickClock, 30000);



function weatherIconForCode(code, night) { return wxIcon(wxIconName(code, !!night)); }




document.addEventListener('error', function (e) {
const t = e.target;
if (t && t.tagName === 'IMG' && t.hasAttribute('data-pinn-rm-on-error')) t.remove();
}, true);
document.addEventListener('load', function (e) {
const t = e.target;
if (t && t.tagName === 'IMG' && t.hasAttribute('data-pinn-rm-narrow') && t.naturalWidth && t.naturalWidth < 24) t.remove();
}, true);

(window.PINN_PARTS = window.PINN_PARTS || []).push('basics');

;
/* js/popups.js */




const modalOpenSnapshots = {};
function snapshotModalFields(modalId) {
const modal = document.getElementById(modalId);
if (!modal) return '';

const els = Array.from(modal.querySelectorAll('input, textarea, select')).filter(el => !el.closest('[data-snap-skip]'));
return els.map(el => {
if (el.type === 'checkbox' || el.type === 'radio') return el.checked ? '1' : '0';
return el.value;
}).join('§');
}


function armModalSnapshot(modalId) {
modalOpenSnapshots[modalId] = snapshotModalFields(modalId);
}
function isModalDirty(modalId) {
if (snapshotModalFields(modalId) !== modalOpenSnapshots[modalId]) return true;


const modal = document.getElementById(modalId);
return !!modal && Array.from(modal.querySelectorAll('[data-snap-skip]')).some(el => {
try { return typeof el.pinnIsDirty === 'function' && !el.classList.contains('hidden') && !!el.pinnIsDirty(); } catch (e) { return false; }
});
}

function attemptCloseModal(modalId, closeFn) {
if (isModalDirty(modalId)) {
if (!confirm(tk('doc.reallyCancelEntriesWill'))) return;
}
closeFn();
}

function wireModalOutsideClick(modalId, closeFn) {
document.getElementById(modalId).addEventListener('click', (e) => {
if (e.target.id !== modalId) return;
attemptCloseModal(modalId, closeFn);
});
}


function isPopupOverlay(el) {
return el && el.nodeType === 1 && el.classList.contains('fixed') && el.classList.contains('inset-0')
&& el.id !== 'appRoot' && !el.classList.contains('hidden');
}
function resetPopupScroll(overlay) {
if (overlay.hasAttribute('data-keep-scroll')) return; 
if (overlay.scrollTop) overlay.scrollTop = 0;
overlay.querySelectorAll('*').forEach(el => { if (el.scrollTop) el.scrollTop = 0; });
}
function scrollPopupToTop(overlay) {
let userMoved = false;
const stop = () => { userMoved = true; };
const evts = ['touchstart', 'wheel', 'mousedown', 'keydown'];
evts.forEach(t => overlay.addEventListener(t, stop, { passive: true, once: true }));
resetPopupScroll(overlay);
requestAnimationFrame(() => { if (!userMoved) resetPopupScroll(overlay); });
setTimeout(() => { if (!userMoved && isPopupOverlay(overlay)) resetPopupScroll(overlay); }, 120);
setTimeout(() => evts.forEach(t => overlay.removeEventListener(t, stop)), 500);
}
new MutationObserver((mutations) => {
mutations.forEach(m => {
if (m.type === 'attributes') {
const wasHidden = (m.oldValue || '').split(/\s+/).includes('hidden');
if (wasHidden && isPopupOverlay(m.target)) scrollPopupToTop(m.target);
} else if (m.type === 'childList') {
m.addedNodes.forEach(n => { if (isPopupOverlay(n)) scrollPopupToTop(n); });
}
});
}).observe(document.body, { attributes: true, attributeFilter: ['class'], attributeOldValue: true, subtree: true, childList: true });


function actualCurrentWeekRange() {
const monday = startOfWeek(new Date());
const sunday = new Date(monday);
sunday.setDate(monday.getDate() + 6);
return { monday, sunday };
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('popups');

;
/* js/timewheel.js */


const ZR_ITEM = 44; 
const ZR_COPIES = 5; 
const ZR_TYPES = ['date', 'time', 'datetime-local'];
let zrState = null; 
function zrPad(n) { return String(n).padStart(2, '0'); }
function zrIsTarget(el) {
return !!el && el.nodeType === 1 && el.tagName === 'INPUT' && ZR_TYPES.includes(el.type) && !el.disabled && !el.closest('[data-no-wheel]');
}
function zrLocale() { try { return sysLocale(); } catch (e) { return undefined; } }

function zrDateFormat() {
try {
const parts = new Intl.DateTimeFormat(zrLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(new Date(2026, 10, 25));
const order = parts.filter(p => p.type === 'day' || p.type === 'month' || p.type === 'year').map(p => p.type[0]);
const lit = parts.find(p => p.type === 'literal');
if (order.length === 3) return { order, sep: lit ? lit.value.trim().slice(0, 1) || lit.value.slice(0, 1) : '.' };
} catch (e) {   }
return { order: ['d', 'm', 'y'], sep: '.' };
}
function zrFmtDate(o, f) {
const map = { d: zrPad(o.d), m: zrPad(o.m), y: String(o.y) };
return f.order.map(k => map[k]).join(f.sep);
}
function zrFmtTime(o) { return zrPad(o.h) + ':' + zrPad(o.min); }
function zrDaysIn(y, m) { return new Date(y, m, 0).getDate(); }

function zrParseDate(text, f) {
const nums = String(text || '').match(/\d+/g);
if (!nums || nums.length < 3) return null;
const o = {};
f.order.forEach((k, i) => { o[k] = Number(nums[i]); });
if (o.y < 100) o.y += 2000;
if (o.m < 1 || o.m > 12 || o.y < 1000 || o.y > 9999 || o.d < 1 || o.d > zrDaysIn(o.y, o.m)) return null;
return { d: o.d, m: o.m, y: o.y };
}
function zrParseTime(text) {
const s = String(text || '').trim();
let h, min;
const m1 = s.match(/^(\d{1,2})\s*[:.h]\s*(\d{1,2})$/);
const m2 = s.match(/^(\d{3,4})$/);
if (m1) { h = Number(m1[1]); min = Number(m1[2]); } else if (m2) { h = Number(m2[1].slice(0, -2)); min = Number(m2[1].slice(-2)); } else return null;
if (h > 23 || min > 59) return null;
return { h, min };
}

function zrNowRounded(step) {
const d = new Date();
const s = Math.max(1, Number(step) || 5) * 60000;
d.setSeconds(0, 0);
return new Date(Math.ceil(d.getTime() / s) * s);
}

function zrNewSlot(dayIso, minutes) {
const r = zrNowRounded(5);

let h = r.getHours(), m = r.getMinutes();
if (r.getDate() !== new Date().getDate()) { h = 23; m = 55; }
const base = /^\d{4}-\d{2}-\d{2}$/.test(String(dayIso || '')) ? dayIso.split('-').map(Number) : null;
const start = base ? new Date(base[0], base[1] - 1, base[2], h, m) : new Date(new Date().setHours(h, m, 0, 0));
const end = new Date(start.getTime() + (Number(minutes) || 60) * 60000);
const iso = d => d.getFullYear() + '-' + zrPad(d.getMonth() + 1) + '-' + zrPad(d.getDate());
return { startDate: iso(start), startTime: zrPad(start.getHours()) + ':' + zrPad(start.getMinutes()), endDate: iso(end), endTime: zrPad(end.getHours()) + ':' + zrPad(end.getMinutes()) };
}

function zrFromValue(kind, v, exact) {
const now = exact || String(v || '') ? new Date() : zrNowRounded(5);
const out = { d: now.getDate(), m: now.getMonth() + 1, y: now.getFullYear(), h: now.getHours(), min: now.getMinutes() };
const dm = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
if (dm) { out.y = Number(dm[1]); out.m = Number(dm[2]); out.d = Number(dm[3]); }
const tm = String(v || '').match(/(?:^|T)(\d{2}):(\d{2})/);
if (tm && kind !== 'date') { out.h = Number(tm[1]); out.min = Number(tm[2]); }
return out;
}
function zrFmtDur(o) { return o.h + ':' + zrPad(o.min) + ':' + zrPad(o.s); }

function zrParseDur(text) {
const nums = String(text || '').trim().match(/\d+/g);
if (!nums || nums.length > 3) return null;
const n = nums.map(Number);
const o = n.length === 1 ? { h: Math.floor(n[0] / 60), min: n[0] % 60, s: 0 } : (n.length === 2 ? { h: n[0], min: n[1], s: 0 } : { h: n[0], min: n[1], s: n[2] });
if (o.h > 23 || o.min > 59 || o.s > 59 || (o.h + o.min + o.s) === 0) return null;
return o;
}
function zrToValue(kind, o) {
const date = o.y + '-' + zrPad(o.m) + '-' + zrPad(o.d);
const time = zrFmtTime(o);
return kind === 'date' ? date : (kind === 'time' ? time : date + 'T' + time);
}
 
function zrColHtml(key, values, loop, label) {
let items = '';
const copies = loop ? ZR_COPIES : 1;
for (let c = 0; c < copies; c++) values.forEach((x, i) => { items += `<div class="zr-item" data-i="${i}">${escapeHtml(x)}</div>`; });
return `<div class="zr-col zr-col-${key}" data-key="${key}" data-n="${values.length}" data-loop="${loop ? 1 : 0}" tabindex="0" role="spinbutton" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="${values.length - 1}">${items}</div>`;
}
function zrColIndex(col) {
const n = Number(col.dataset.n);
const i = Math.round(col.scrollTop / ZR_ITEM);
return col.dataset.loop === '1' ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
}
function zrColSet(col, i, smooth) {
const n = Number(col.dataset.n);
const top = ((col.dataset.loop === '1' ? Math.floor(ZR_COPIES / 2) * n : 0) + i) * ZR_ITEM;
if (smooth && col.scrollTo) col.scrollTo({ top, behavior: 'smooth' }); else col.scrollTop = top;
}

function zrPaint(col) {
const pad = (col.clientHeight - ZR_ITEM) / 2;
const mid = col.scrollTop + col.clientHeight / 2;
const items = col.children;
col.querySelectorAll('.zr-item.on').forEach(x => x.classList.remove('on'));
const first = Math.max(0, Math.floor(col.scrollTop / ZR_ITEM) - 2), last = Math.min(items.length - 1, first + 9);
for (let i = first; i <= last; i++) {
const dist = (pad + (i + 0.5) * ZR_ITEM - mid) / ZR_ITEM;
const a = Math.max(-1, Math.min(1, dist / 3));
items[i].style.transform = 'rotateX(' + (-a * 62).toFixed(1) + 'deg) scale(' + (1 - Math.abs(a) * 0.12).toFixed(3) + ')';
items[i].style.opacity = (1 - Math.min(0.8, Math.abs(dist) * 0.3)).toFixed(2);
items[i].classList.toggle('on', Math.abs(dist) < 0.5);
}
col.setAttribute('aria-valuenow', zrColIndex(col));
}
 
function zrEnsureModal() {
let m = document.getElementById('zrModal');
if (m) return m;
m = document.createElement('div');
m.id = 'zrModal';
m.className = 'zr-modal fixed inset-0 hidden';
m.setAttribute('data-keep-scroll', '');
m.setAttribute('data-no-wheel', '');
m.innerHTML = `<div class="zr-dialog" role="dialog" aria-modal="true" aria-labelledby="zrTitle">
      <div id="zrTitle" class="zr-title"></div>
      <input id="zrText" class="zr-text" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" />
      <p id="zrErr" class="zr-err" aria-live="polite"></p>
      <div id="zrWheels" class="zr-wheels"></div>
      <div class="zr-foot">
        <button type="button" id="zrClear" class="zr-btn zr-link"></button>
        <button type="button" id="zrNow" class="zr-btn zr-link"></button>
        <span class="zr-fill"></span>
        <button type="button" id="zrCancel" class="zr-btn"></button>
        <button type="button" id="zrOk" class="zr-btn zr-primary"></button>
      </div>
    </div>`;
document.body.appendChild(m);
m.addEventListener('click', (e) => { if (e.target === m) zrClose(); });
m.addEventListener('keydown', (e) => {
if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zrClose(); }
});
document.getElementById('zrCancel').addEventListener('click', zrClose);
document.getElementById('zrOk').addEventListener('click', zrConfirm);
document.getElementById('zrClear').addEventListener('click', () => zrCommit(''));
document.getElementById('zrNow').addEventListener('click', () => { zrSetParts(zrFromValue(zrState.kind, '', true), true); zrSyncText(); });
const text = document.getElementById('zrText');

document.getElementById('zrWheels').addEventListener('pointerdown', () => { if (document.activeElement === text) text.blur(); });
text.addEventListener('blur', () => { if (zrState && zrReadText()) zrSyncText(); });
text.addEventListener('input', () => {
const o = zrReadText();
document.getElementById('zrErr').textContent = '';
if (o) zrSetParts(o, true);
});
text.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); zrConfirm(); } });
return m;
}

function zrReadText() {
if (!zrState) return null;
const t = document.getElementById('zrText').value;
if (zrState.kind === 'duration') return zrParseDur(t);
const cur = zrCurrent();
if (zrState.kind === 'time') { const x = zrParseTime(t); return x ? Object.assign(cur, x) : null; }
if (zrState.kind === 'date') { const x = zrParseDate(t, zrState.fmt); return x ? Object.assign(cur, x) : null; }
const parts = t.trim().split(/\s+/);
const d = zrParseDate(parts[0], zrState.fmt);
const tm = zrParseTime(parts.slice(1).join(''));
return d && tm ? Object.assign(cur, d, tm) : null;
}
function zrCurrent() {
const c = zrState.cols;
if (zrState.kind === 'duration') return { h: zrColIndex(c.h), min: zrColIndex(c.min), s: zrColIndex(c.s) };
const o = zrFromValue(zrState.kind, '');
if (c.d) { o.d = zrColIndex(c.d) + 1; o.m = zrColIndex(c.m) + 1; o.y = zrState.years[zrColIndex(c.y)]; }
if (c.h) { o.h = zrColIndex(c.h); o.min = zrColIndex(c.min); }
if (c.d) o.d = Math.min(o.d, zrDaysIn(o.y, o.m));
return o;
}
function zrSetParts(o, smooth) {
const c = zrState.cols;
if (c.s) zrColSet(c.s, o.s || 0, smooth);
if (c.d) {
const yi = zrState.years.indexOf(o.y);
zrColSet(c.d, o.d - 1, smooth); zrColSet(c.m, o.m - 1, smooth); zrColSet(c.y, yi < 0 ? 0 : yi, smooth);
}
if (c.h) { zrColSet(c.h, o.h, smooth); zrColSet(c.min, o.min, smooth); }
if (!smooth) Object.values(c).forEach(zrPaint);
}
function zrText(o) {
if (zrState.kind === 'duration') return zrFmtDur(o);
if (zrState.kind === 'time') return zrFmtTime(o);
if (zrState.kind === 'date') return zrFmtDate(o, zrState.fmt);
return zrFmtDate(o, zrState.fmt) + ' ' + zrFmtTime(o);
}

function zrSyncText() {
const t = document.getElementById('zrText');
if (document.activeElement === t) return;
t.value = zrText(zrCurrent());
}
function zrTitleOf(input, kind) {
let label = '';
if (input.id) { const l = document.querySelector('label[for="' + CSS.escape(input.id) + '"]'); if (l) label = l.textContent; }
if (!label) label = input.getAttribute('aria-label') || input.title || '';
if (!label) { const l = input.closest('label'); if (l) label = l.textContent; }
if (!label) {
const box = input.parentElement;
const prev = box && box.querySelector('label');
if (prev && prev.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING) label = prev.textContent;
}
label = String(label || '').replace(/\s+/g, ' ').trim().slice(0, 60);
return label || tk(kind === 'time' ? 'zr.time' : (kind === 'date' ? 'zr.date' : 'zr.dateTime'));
}
function zrOpen(input) {
if (!zrIsTarget(input)) return;
const m = zrEnsureModal();
const kind = input.type === 'datetime-local' ? 'datetime' : input.type;
const fmt = zrDateFormat();
const o = zrFromValue(kind, input.value);
const minY = /^\d{4}/.test(input.min || '') ? Number(input.min.slice(0, 4)) : Math.min(o.y, new Date().getFullYear() - 110);
const maxY = /^\d{4}/.test(input.max || '') ? Number(input.max.slice(0, 4)) : Math.max(o.y, new Date().getFullYear() + 15);
const years = [];
for (let y = minY; y <= maxY; y++) years.push(y);
zrState = { input, kind, fmt, years, cols: {} };
const months = [];
for (let i = 0; i < 12; i++) months.push(new Date(2026, i, 1).toLocaleDateString(zrLocale(), { month: 'short' }).replace(/\.$/, ''));
const days = [];
for (let i = 1; i <= 31; i++) days.push(String(i));
const hours = [], mins = [];
for (let i = 0; i < 24; i++) hours.push(zrPad(i));
for (let i = 0; i < 60; i++) mins.push(zrPad(i));

const dateCols = { d: zrColHtml('d', days, true, tk('zr.day')), m: zrColHtml('m', months, true, tk('zr.month')), y: zrColHtml('y', years.map(String), false, tk('zr.year')) };
let html = '<div class="zr-band" aria-hidden="true"></div>';
if (kind !== 'time') html += '<div class="zr-group">' + fmt.order.map(k => dateCols[k]).join('') + '</div>';
if (kind !== 'date') html += '<div class="zr-group">' + zrColHtml('h', hours, true, tk('zr.hour')) + '<span class="zr-sep" aria-hidden="true">:</span>' + zrColHtml('min', mins, true, tk('zr.minute')) + '</div>';
const wheels = document.getElementById('zrWheels');
wheels.innerHTML = html;
wheels.className = 'zr-wheels is-' + kind;
wheels.querySelectorAll('.zr-col').forEach(col => { zrState.cols[col.dataset.key] = col; zrWireCol(col); });
document.getElementById('zrTitle').textContent = zrTitleOf(input, kind);
const text = document.getElementById('zrText');
text.placeholder = kind === 'time' ? '18:30' : (kind === 'date' ? zrFmtDate({ d: 24, m: 12, y: 2026 }, fmt) : zrFmtDate({ d: 24, m: 12, y: 2026 }, fmt) + ' 18:30');
text.setAttribute('aria-label', tk('zr.typeHint'));
document.getElementById('zrErr').textContent = '';
const clear = document.getElementById('zrClear');
clear.textContent = tk('zr.clear');
clear.classList.toggle('hidden', !!input.required);
const nowBtn = document.getElementById('zrNow');
nowBtn.textContent = tk(kind === 'date' ? 'common.today' : 'zr.now');
nowBtn.classList.remove('hidden');
document.getElementById('zrCancel').textContent = tk('common.cancel');
document.getElementById('zrOk').textContent = tk('zr.ok');
m.classList.remove('hidden');
zrSetParts(o, false);
text.value = zrText(o);

if (zrFinePointer()) { text.focus(); text.select(); } else (document.getElementById('zrOk')).focus({ preventScroll: true });
}
function zrWireCol(col) {
let frame = 0, settle = 0;
col.addEventListener('scroll', () => {
if (!frame) frame = requestAnimationFrame(() => { frame = 0; zrPaint(col); if (zrState) zrSyncText(); });
clearTimeout(settle);
settle = setTimeout(() => {
if (!zrState) return;

if (col.dataset.loop === '1') {
const n = Number(col.dataset.n), i = zrColIndex(col);
if (Math.abs(col.scrollTop - (Math.floor(ZR_COPIES / 2) * n + i) * ZR_ITEM) > n * ZR_ITEM / 2) zrColSet(col, i, false);
}

const c = zrState.cols;
if (c.d) {
const o = zrCurrent();
const di = zrColIndex(c.d) + 1;
if (di > zrDaysIn(o.y, o.m)) zrColSet(c.d, zrDaysIn(o.y, o.m) - 1, true);
}
}, 160);
}, { passive: true });
col.addEventListener('click', (ev) => {
const it = ev.target.closest('.zr-item');
if (it) col.scrollTo({ top: Array.prototype.indexOf.call(col.children, it) * ZR_ITEM, behavior: 'smooth' });
});
col.addEventListener('keydown', (ev) => {
if (ev.key === 'Enter') { ev.preventDefault(); zrConfirm(); return; }
if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
ev.preventDefault();
const n = Number(col.dataset.n);
let i = zrColIndex(col) + (ev.key === 'ArrowUp' ? -1 : 1);
i = col.dataset.loop === '1' ? (i + n) % n : Math.max(0, Math.min(n - 1, i));
zrColSet(col, i, true);
});
}
function zrClose() {
const m = document.getElementById('zrModal');
if (m) m.classList.add('hidden');
const input = zrState && zrState.input;
zrState = null;

if (input && document.contains(input) && zrFinePointer()) { try { input.focus({ preventScroll: true }); } catch (e) {   } }
}
function zrFinePointer() { return !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches); }

function zrOpenDuration(opts) {
opts = opts || {};
zrEnsureModal();
const m = document.getElementById('zrModal');
const secs = Math.max(0, Math.round(Number(opts.secs) || 600));
const o = { h: Math.min(23, Math.floor(secs / 3600)), min: Math.floor(secs / 60) % 60, s: secs % 60 };
zrState = { input: null, kind: 'duration', cols: {}, onDone: typeof opts.onDone === 'function' ? opts.onDone : null };
const hours = [], sixty = [];
for (let i = 0; i < 24; i++) hours.push(String(i));
for (let i = 0; i < 60; i++) sixty.push(zrPad(i));
const wheels = document.getElementById('zrWheels');
wheels.innerHTML = '<div class="zr-band" aria-hidden="true"></div><div class="zr-group">' + zrColHtml('h', hours, true, tk('zr.hour'))
+ '<span class="zr-sep" aria-hidden="true">:</span>' + zrColHtml('min', sixty, true, tk('zr.minute'))
+ '<span class="zr-sep" aria-hidden="true">:</span>' + zrColHtml('s', sixty, true, tk('zr.second')) + '</div>';
wheels.className = 'zr-wheels is-duration';
wheels.querySelectorAll('.zr-col').forEach(col => { zrState.cols[col.dataset.key] = col; zrWireCol(col); });
document.getElementById('zrTitle').textContent = String(opts.title || tk('zr.duration')).slice(0, 60);
const text = document.getElementById('zrText');
text.placeholder = '0:10:00';
text.setAttribute('aria-label', tk('zr.typeHint'));
document.getElementById('zrErr').textContent = '';
document.getElementById('zrClear').classList.add('hidden');
document.getElementById('zrNow').classList.add('hidden');
document.getElementById('zrCancel').textContent = tk('common.cancel');
document.getElementById('zrOk').textContent = tk('zr.ok');
m.classList.remove('hidden');
zrSetParts(o, false);
text.value = zrText(o);
if (zrFinePointer()) { text.focus(); text.select(); } else document.getElementById('zrOk').focus({ preventScroll: true });
}
function zrConfirm() {
if (!zrState) return;
const text = document.getElementById('zrText');
let o = zrCurrent();

if (text.value.trim() && text.value !== zrText(o)) {
const t = zrReadText();
if (!t) {
document.getElementById('zrErr').textContent = tk('zr.invalid', { example: text.placeholder });
return;
}
o = t;
}
if (zrState.kind === 'duration') {
const done = zrState.onDone;
const secs = o.h * 3600 + o.min * 60 + o.s;
if (!secs) { document.getElementById('zrErr').textContent = tk('zr.invalid', { example: text.placeholder }); return; }
zrClose();
if (done) done(secs);
return;
}
let v = zrToValue(zrState.kind, o);
const input = zrState.input;

if (input.min && v < input.min) v = input.min;
if (input.max && v > input.max) v = input.max;
zrCommit(v);
}
function zrCommit(v) {
if (!zrState) return;
const input = zrState.input;
const changed = input.value !== v;
input.value = v;
zrClose();
if (changed) {
input.dispatchEvent(new Event('input', { bubbles: true }));
input.dispatchEvent(new Event('change', { bubbles: true }));
}
}
 
function zrPrepare(root) {
const list = root && root.nodeType === 1 ? (zrIsTarget(root) ? [root] : Array.from(root.querySelectorAll('input[type="date"], input[type="time"], input[type="datetime-local"]'))) : [];
list.forEach(el => {
if (el.dataset.zr === '1' || !zrIsTarget(el)) return;
el.dataset.zr = '1';
el.readOnly = true; 
el.classList.add('zr-field');
});
}
function zrFromEvent(e) {
const el = e.target && e.target.closest ? e.target.closest('input') : null;
return el && el.dataset.zr === '1' && zrIsTarget(el) ? el : null;
}
document.addEventListener('click', (e) => {
const el = zrFromEvent(e);
if (!el) return;
e.preventDefault();
zrOpen(el);
}, true);

let zrTouch = null;
document.addEventListener('touchstart', (e) => {
const el = zrFromEvent(e);
const t = e.touches && e.touches[0];
zrTouch = el && t ? { el, x: t.clientX, y: t.clientY } : null;
}, { capture: true, passive: true });
document.addEventListener('touchend', (e) => {
if (!zrTouch) return;
const start = zrTouch;
zrTouch = null;
const t = e.changedTouches && e.changedTouches[0];
if (!t || zrFromEvent(e) !== start.el || Math.abs(t.clientX - start.x) > 10 || Math.abs(t.clientY - start.y) > 10) return;
e.preventDefault();
zrOpen(start.el);
}, { capture: true, passive: false });

document.addEventListener('focusin', (e) => {
const el = zrFromEvent(e);
if (el && !zrFinePointer()) el.blur();
}, true);
document.addEventListener('keydown', (e) => {
const el = zrFromEvent(e);
if (!el || !['Enter', ' ', 'ArrowDown'].includes(e.key)) return;
e.preventDefault();
zrOpen(el);
}, true);
if (document.body) {
zrPrepare(document.body);
new MutationObserver((list) => {
list.forEach(m => {
if (m.type === 'childList') m.addedNodes.forEach(n => zrPrepare(n));
else if (m.type === 'attributes' && zrIsTarget(m.target)) zrPrepare(m.target);
});
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['type', 'disabled'] });
}
window.pinnTimeWheel = {
isOn: () => true,
open: (input) => zrOpen(input),
duration: (opts) => zrOpenDuration(opts),
newSlot: (dayIso, minutes) => zrNewSlot(dayIso, minutes),
};

(window.PINN_PARTS = window.PINN_PARTS || []).push('timewheel');

;
/* js/connection.js */











const PB_URL = (location.protocol === 'http:' || location.protocol === 'https:')
? location.origin
: 'http://localhost:8090'; 
const pb = new PocketBase(PB_URL);


const LS_DEVICE_ID = 'pinn.deviceId';
function pinnDeviceId() {
try {
let id = localStorage.getItem(LS_DEVICE_ID) || '';
if (!/^[A-Za-z0-9_-]{8,64}$/.test(id)) {
const b = new Uint8Array(18);
window.crypto.getRandomValues(b);
id = Array.from(b, x => ('0' + x.toString(16)).slice(-2)).join('');
localStorage.setItem(LS_DEVICE_ID, id);
}
return id;
} catch (e) { return ''; }
}

function pinnDeviceType() {
const ua = navigator.userAgent || '';
const touch = (navigator.maxTouchPoints || 0) > 1;
if (/iPad/.test(ua) || (/Macintosh/.test(ua) && touch)) return 'tablet';
if (/iPhone|iPod/.test(ua)) return 'phone';
if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'phone' : 'tablet';
try {
const hints = navigator.userAgentData;
if (hints && typeof hints.mobile === 'boolean' && hints.mobile) return 'phone';
} catch (e) {   }
if (/Macintosh|Mac OS X|Windows|CrOS|Linux/.test(ua) && !touch) return 'desktop';
let small = 9999;
try { small = Math.min(screen.width || 9999, screen.height || 9999); } catch (e) { small = 9999; }
if (touch && small < 600) return 'phone';
if (touch) return 'tablet';
return 'desktop';
}
function pinnDeviceName() {
const ua = navigator.userAgent || '';
const type = pinnDeviceType();
let dev = '';
if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) dev = 'iPad';
else if (/iPhone|iPod/.test(ua)) dev = 'iPhone';
else if (/Android/.test(ua)) dev = /Mobile/.test(ua) ? tk('devices.androidPhone') : tk('devices.androidTablet');
else if (/Macintosh|Mac OS X/.test(ua)) dev = 'Mac';
else if (/Windows/.test(ua)) dev = tk('devices.windowsPc');
else if (/CrOS/.test(ua)) dev = 'Chromebook';
else if (/Linux/.test(ua)) dev = tk('devices.linuxPc');
if (!dev) {

let platform = '';
try { platform = (navigator.userAgentData && navigator.userAgentData.platform) || ''; } catch (e) { platform = ''; }
if (/android/i.test(platform)) dev = type === 'phone' ? tk('devices.androidPhone') : tk('devices.androidTablet');
else if (type !== 'desktop') dev = type === 'phone' ? tk('devices.phone') : tk('devices.tablet');
else if (/mac/i.test(platform)) dev = 'Mac';
else if (/win/i.test(platform)) dev = tk('devices.windowsPc');
else if (/chrome os/i.test(platform)) dev = 'Chromebook';
else dev = type === 'phone' ? tk('devices.phone') : (type === 'tablet' ? tk('devices.tablet') : tk('devices.computer'));
}
let br = '';
if (/EdgA?\/|EdgiOS/.test(ua)) br = 'Edge';
else if (/SamsungBrowser/.test(ua)) br = 'Samsung Internet';
else if (/Firefox|FxiOS/.test(ua)) br = 'Firefox';
else if (/OPR\//.test(ua)) br = 'Opera';
else if (/Chrome|CriOS/.test(ua)) br = 'Chrome';
else if (/Safari/.test(ua)) br = 'Safari';
let standalone = false;
try { standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) { standalone = false; }
let name = dev + (standalone ? (' ' + tk('devices.app')) : (br ? ' · ' + br : ''));
try {
const d = JSON.parse(localStorage.getItem('pinn.dashboard') || 'null');
if (d && d.key) name = tk('devices.familyDashboard') + (d.name ? ' „' + String(d.name).slice(0, 40) + '“' : '') + ' · ' + dev;
} catch (e) {   }
return name.slice(0, 100);
}


const PINN_AUTH_URL = /\/api\/(pinn\/(login|password|dashboard\/login|sessions\/logout-all|sitzungen\/alle-abmelden)|collections\/(profiles|benutzer)\/auth-)/;

function pinnSignedOutHeader(res) {
try { return res.headers.get('X-Pinn-Signed-Out') === '1' || res.headers.get('X-Pinn-Abgemeldet') === '1'; } catch (e) { return false; }
}
(function () {
if (!window.fetch) return;
const origFetch = window.fetch.bind(window);
window.fetch = function (input, init) {
try {
const url = typeof input === 'string' ? input : ((input && input.url) || '');
if (PINN_AUTH_URL.test(url)) {
const opts = Object.assign({}, init || {});
const h = new Headers(opts.headers || (typeof input !== 'string' && input && input.headers) || undefined);
const id = pinnDeviceId();
if (id) h.set('X-Pinn-Device-Id', id);
h.set('X-Pinn-Device', encodeURIComponent(pinnDeviceName()));
opts.headers = h;
return origFetch(input, opts);
}
} catch (e) {   }
return origFetch(input, init);
};
})();

pb.afterSend = function (response, data) {
try {
if (response && response.status === 401 && pinnSignedOutHeader(response)) handleRemoteLogout();
} catch (e) {   }
return data;
};


let remoteLogoutDone = false;
async function handleRemoteLogout() {
if (remoteLogoutDone) return;
remoteLogoutDone = true;
try { if (typeof isDashboardDevice === 'function' && isDashboardDevice()) { returnToDashboard(); return; } } catch (e) {   }
try { localStorage.removeItem('pinn.pushWanted'); } catch (e) {   }
try {
const reg = navigator.serviceWorker ? await navigator.serviceWorker.getRegistration('/') : null;
const sub = reg && reg.pushManager ? await reg.pushManager.getSubscription() : null;
if (sub) await sub.unsubscribe();
} catch (e) {   }
try { if (typeof clearAppBadgeNow === 'function') clearAppBadgeNow(); } catch (e) {   }
pb.authStore.clear();
try {
['pinn.cache', 'pinn.pendingSync', 'pinn.outbox', 'pinn.taskCache', 'pinn.icsCache', 'pinn.profileCache', 'pinn.sessionOnly'].forEach(k => localStorage.removeItem(k));
sessionStorage.removeItem('pinn.sessionAlive');
} catch (e) {   }
try { if (window.caches) { await caches.delete('pinn-data'); await caches.delete('pinn-daten'); } } catch (e) {   }
alert(tk('app.deviceLoggedOut'));
location.reload();
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('connection');

;
/* js/user.js */




const PINN_USERS = 'profiles';


const DB_FORMER_FIELDS = {
profiles: { familie: 'family', rolle: 'role', mitglied: 'member', push_einstellungen: 'push_settings', systemrechte: 'system_rights', design_einstellungen: 'design_settings' },
documents: { dateien: 'files', titel: 'title', kategorie: 'category', mitglied: 'member', datum: 'date', aussteller: 'issuer', betrag: 'amount', kaufdatum: 'purchase_date', gewaehrleistung_bis: 'statutory_warranty_until', garantie_bis: 'warranty_until', gueltig_bis: 'valid_until', erinnern: 'remind', notiz: 'note', groesse: 'size', erstellt_von: 'created_by', sichtbar: 'visible', kasse: 'fund', familie: 'family' },
finance_documents: { datei: 'file', bezug: 'reference', typ: 'type', datum: 'date', groesse: 'size', erstellt_von: 'created_by', familie: 'family', kasse: 'fund' },
recipe_images: { bild: 'image', familie: 'family' },
};



const DB_FORMER_VALUES = {
profiles: { rolle: { hauptadmin: 'main_admin', mitglied: 'member', gast: 'guest' } },
};
function dbValueMap(kind, old, back) {
const m = (DB_FORMER_VALUES[kind] || {})[old];
if (!m) return null;
if (!back) return m;
const out = {};
Object.keys(m).forEach(k => { out[m[k]] = k; });
return out;
}
function dbMapValue(map, v) { return (map && typeof v === 'string' && Object.prototype.hasOwnProperty.call(map, v)) ? map[v] : v; }
function dbAliases(rec, kind) {
const map = DB_FORMER_FIELDS[kind];
if (!rec || typeof rec !== 'object' || !map) return rec;
Object.keys(map).forEach(old => {
if (Object.prototype.hasOwnProperty.call(rec, old)) return;
const newName = map[old];
const toFormer = dbValueMap(kind, old, true);
const toNew = dbValueMap(kind, old, false);
try {
Object.defineProperty(rec, old, { configurable: true, enumerable: false, get() { return dbMapValue(toFormer, rec[newName]); }, set(v) { rec[newName] = dbMapValue(toNew, v); } });
} catch (e) {   }
});
return rec;
}
function dbFormer(rec, kind) {
const map = DB_FORMER_FIELDS[kind] || {};
const out = Object.assign({}, rec || {});
Object.keys(map).forEach(old => { if (map[old] in out && !(old in out)) { out[old] = dbMapValue(dbValueMap(kind, old, true), out[map[old]]); delete out[map[old]]; } });
return out;
}
function dbNew(obj, kind) {
const map = DB_FORMER_FIELDS[kind] || {};
const out = {};
Object.keys(obj || {}).forEach(k => {
const own = Object.prototype.hasOwnProperty.call(map, k);
out[own ? map[k] : k] = own ? dbMapValue(dbValueMap(kind, k, false), obj[k]) : obj[k];
});
return out;
}
function dbField(kind, old) {
const map = DB_FORMER_FIELDS[kind] || {};
return Object.prototype.hasOwnProperty.call(map, old) ? map[old] : old;
}
const LS_SESSION_ONLY = 'pinn.sessionOnly';
const SS_SESSION_ALIVE = 'pinn.sessionAlive';
let lastLoginPassword = null; 
function currentUser() {
return dbAliases(pb.authStore.record || pb.authStore.model || null, 'profiles');
}

function isCurrentUserAdmin() {
const u = currentUser();
return !!(u && u.role === 'admin' && u.family);
}

function isCurrentUserMainAdmin() {
const u = currentUser();
return !!(u && u.role === 'main_admin');
}

async function postJson(url, payload) {
const res = await apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload || {}) });
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error) throw new Error(body.error || body.message || tk('common.actionFailed'));
return body;
}


let familyProfiles = []; 
async function loadFamilyProfiles() {
try {
familyProfiles = (await pb.collection(PINN_USERS).getFullList({ sort: 'username' })).map(p => dbAliases(p, 'profiles'));
try { localStorage.setItem('pinn.profileCache', JSON.stringify({ family: (currentUser() && currentUser().family) || '', list: familyProfiles })); } catch (e2) {   }
try { if (familyRecordId) { applyRoleRestrictions(); } } catch (e4) {   }
return true;
} catch (e) {

if (!familyProfiles.length) {
try {
const c = JSON.parse(localStorage.getItem('pinn.profileCache') || 'null');
if (c && c.family === ((currentUser() && currentUser().family) || '') && Array.isArray(c.list)) familyProfiles = c.list.map(p => dbAliases(p, 'profiles'));
} catch (e3) {   }
}
return false;
}
}
function profileForMember(memberId) {
return memberId ? (familyProfiles.find(p => p.member === memberId) || null) : null;
}

function unlinkedProfiles() {
return familyProfiles.filter(p => p.role !== 'guest' && (!p.member || !memberById(p.member)));
}

function currentMember() {
const u = currentUser();
if (!u) return null;
const p = familyProfiles.find(x => x.id === u.id);
const mid = (p && p.member) || u.member;
return mid ? (memberById(mid) || null) : null;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('user');

;
/* js/alerts.js */




let pushConfig = null;
let pushRegPromise = null;
let pushLastError = '';
let pushAutoSyncEnabled = false; 
let pushLastAutoSync = 0;
let pushSyncRunning = null;



const LS_PUSH_WANTED = 'pinn.pushWanted';
function pushWanted() {
try { return localStorage.getItem(LS_PUSH_WANTED) === '1'; } catch (e) { return false; }
}
function setPushWanted(on) {
try {
if (on) localStorage.setItem(LS_PUSH_WANTED, '1');
else localStorage.removeItem(LS_PUSH_WANTED);
} catch (e) {   }
}
function pushSupported() {
return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}
function isStandaloneApp() {
return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
}
function isAppleMobile() {
return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
function isAndroidDevice() {
return /Android/i.test(navigator.userAgent || '');
}



let pwaInstallPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => {
e.preventDefault();
pwaInstallPrompt = e;
updateAndroidInstallUi();
});
window.addEventListener('appinstalled', () => {
pwaInstallPrompt = null;
updateAndroidInstallUi();
});
function updateAndroidInstallUi() {
const box = document.getElementById('pushAndroidInstallBox');
if (!box) return;
const show = isAndroidDevice() && !isStandaloneApp() && pushSupported();
box.classList.toggle('hidden', !show);
document.getElementById('pushAndroidInstallBtn').classList.toggle('hidden', !show || !pwaInstallPrompt);
document.getElementById('pushAndroidInstallManual').classList.toggle('hidden', !show || !!pwaInstallPrompt);
}
function base64UrlToUint8Array(b64) {
const padded = (b64 + '='.repeat((4 - b64.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/');
const raw = atob(padded);
const out = new Uint8Array(raw.length);
for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
return out;
}
function deviceLabel() {
const ua = navigator.userAgent;
if (/iPhone/.test(ua)) return 'iPhone';
if (/iPad/.test(ua) || isAppleMobile()) return 'iPad';
if (/Android/.test(ua)) return 'Android';
if (/Macintosh/.test(ua)) return 'Mac';
if (/Windows/.test(ua)) return 'Windows';
return 'Browser';
}
function pushWithTimeout(promise, ms, message) {
let timer = null;
return Promise.race([
promise,
new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(message)), ms); }),
]).finally(() => clearTimeout(timer));
}
function sameKey(a, b) {
if (!a || !b) return false;
const x = new Uint8Array(a), y = new Uint8Array(b);
if (x.length !== y.length) return false;
for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false;
return true;
}


function getPushRegistration() {
if (!('serviceWorker' in navigator)) return Promise.reject(new Error(tk('account.push.err.noServiceWorker')));
if (!pushRegPromise) {
pushRegPromise = (async () => {
let reg = null;
try { reg = await navigator.serviceWorker.getRegistration('/'); } catch (e) { reg = null; }
if (!reg) reg = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
if (reg.active) return reg;
return await pushWithTimeout(navigator.serviceWorker.ready, 15000, tk('account.push.err.swNotStarting'));
})().catch(e => { pushRegPromise = null; throw e; });
}
return pushRegPromise;
}
async function currentPushSubscription() {
if (!pushSupported()) return null;
try {
const reg = await getPushRegistration();
if (!reg || !reg.pushManager) return null;
return await reg.pushManager.getSubscription();
} catch (e) {
return null;
}
}
async function sendSubscriptionToServer(sub) {
const j = sub.toJSON();

const label = typeof pinnDeviceName === 'function' ? pinnDeviceName() : deviceLabel();
await postJson('/api/pinn/push/subscription', { endpoint: j.endpoint, keys: j.keys, device: label });

try {
const reg = await getPushRegistration();
const worker = (reg && reg.active) || navigator.serviceWorker.controller;
if (worker) worker.postMessage({ type: 'pinn-endpoint', endpoint: j.endpoint });
} catch (e) {   }
}


const LS_PUSH_SETTINGS = 'pinn.pushSettings';

const PUSH_FORMER_KEYS = { termine: 'events', vorlauf: 'lead', ohneZuweisung: 'unassigned', tagesuebersicht: 'dailySummary',
uhrzeit: 'summaryTime', tagesHaushalt: 'dailyHousehold', zuweisungen: 'assignments', alleErledigt: 'allDone', kindAufgabe: 'kidTask',
kindAlle: 'kidAllDone', pwAlle: 'boardAll', pwMich: 'boardMe', pwAntworten: 'boardReplies', pwErinnerung: 'boardReminder',
vorrat: 'pantry' };
function pushSettingsNew(st) {
if (!st || typeof st !== 'object') return st;
const out = {};
Object.keys(st).forEach(k => {
const n = PUSH_FORMER_KEYS[k] || k;
if (n !== k && Object.prototype.hasOwnProperty.call(st, n)) return;
out[n] = st[k];
});
return out;
}
function cachedPushSettings() {
try {
const raw = JSON.parse(localStorage.getItem(LS_PUSH_SETTINGS) || 'null');
const u = currentUser();
return raw && raw.settings && u && raw.user === u.id ? pushSettingsNew(raw.settings) : null;
} catch (e) { return null; }
}
function cachePushSettings(settings) {
try {
const u = currentUser();
if (u && settings) localStorage.setItem(LS_PUSH_SETTINGS, JSON.stringify({ user: u.id, settings }));
} catch (e) {   }
}
async function loadPushConfig() {
const res = await apiFetch('/api/pinn/push/config', { cache: 'no-store' });
const cfg = await res.json();
if (!cfg || typeof cfg !== 'object' || !cfg.settings) throw new Error((cfg && (cfg.error || cfg.message)) || tk('common.noConnection'));
pushConfig = cfg;
cachePushSettings(cfg.settings);
return pushConfig;
}

function requestNotificationPermission() {
return new Promise(resolve => {
let done = false;
const finish = v => { if (!done) { done = true; resolve(v || Notification.permission); } };
try {
const p = Notification.requestPermission(finish);
if (p && typeof p.then === 'function') p.then(finish, () => finish(Notification.permission));
} catch (e) {
finish(Notification.permission);
}
});
}
function pushSubscribeErrorText(e) {
const name = (e && e.name) || '';
const msg = (e && e.message) || String(e || '');
if (name === 'NotAllowedError') {
if (isAppleMobile()) return tk('account.push.err.iosRejected');
if (isAndroidDevice()) return tk('account.push.err.androidRejected');
return tk('account.push.err.notAllowed');
}
if (name === 'InvalidStateError' || name === 'AbortError') {
return tk('account.push.err.subscribeRetry', { error: name + ': ' + msg });
}
return tk('account.push.err.subscribeFailed', { error: (name ? '(' + name + ') ' : '') + msg });
}
async function enablePushOnThisDevice() {

const permission = await requestNotificationPermission();
if (permission === 'denied') {
throw new Error(tk(isAppleMobile() ? 'account.push.err.blockedIos'
: (isAndroidDevice() ? 'account.push.err.blockedAndroid' : 'account.push.err.blockedBrowser')));
}
if (permission !== 'granted') throw new Error(tk('account.push.err.dismissed'));
if (!pushConfig || !pushConfig.publicKey) await loadPushConfig();
if (!pushConfig.available || !pushConfig.publicKey) throw new Error(pushConfig.message || tk('account.push.err.serverUnavailable'));
const reg = await getPushRegistration();
if (!reg || !reg.pushManager) throw new Error(tk('account.push.err.deviceUnsupported'));
const key = base64UrlToUint8Array(pushConfig.publicKey);
let sub = null;
try { sub = await reg.pushManager.getSubscription(); } catch (e) { sub = null; }
if (sub && sub.options && sub.options.applicationServerKey && !sameKey(sub.options.applicationServerKey, key)) {

try { await sub.unsubscribe(); } catch (e) {   }
sub = null;
}
if (!sub) {
try {
sub = await pushWithTimeout(
reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }),
20000, tk('account.push.err.serviceTimeout'));
} catch (e) {
throw new Error(e && e.name ? pushSubscribeErrorText(e) : (e.message || String(e)));
}
}
if (!sub) throw new Error(tk('account.push.err.noAddress'));
setPushWanted(true);
try {
await sendSubscriptionToServer(sub);
} catch (e) {
throw new Error(tk('account.push.err.serverRegister', { error: e.message }));
}
hidePushRestore();
return sub;
}
async function disablePushOnThisDevice() {
setPushWanted(false);
hidePushRestore();
const sub = await currentPushSubscription();
if (!sub) return;
try { await postJson('/api/pinn/push/subscription-delete', { endpoint: sub.endpoint }); } catch (e) {   }
try { await sub.unsubscribe(); } catch (e) {   }
}







function pushMayResubscribe() {
if (!('Notification' in window)) return false;
if (Notification.permission === 'granted') return true;
return Notification.permission === 'default' && isAppleMobile() && isStandaloneApp() && pushWanted();
}
function syncPushSubscription(opts) {
if (!pushSupported() || !window.isSecureContext) return Promise.resolve(null);
if (pushSyncRunning) return pushSyncRunning;
const offer = !!(opts && opts.offer);
pushSyncRunning = (async () => {
try {
const reg = await getPushRegistration();
if (!reg || !reg.pushManager) return null;
try { reg.update().catch(() => {   }); } catch (e) {   }
let sub = null;
try { sub = await reg.pushManager.getSubscription(); } catch (e) { sub = null; }
if (sub) setPushWanted(true); 
if (Notification.permission === 'denied') return sub;
let cfg = null;
try { cfg = await loadPushConfig(); } catch (e) { cfg = null; }


if (!sub && cfg && cfg.wasOn) setPushWanted(true);
if (!pushWanted()) return sub;
const serverKey = cfg && cfg.available && cfg.publicKey ? base64UrlToUint8Array(cfg.publicKey) : null;
if (sub && serverKey && sub.options && sub.options.applicationServerKey && !sameKey(sub.options.applicationServerKey, serverKey)) {

try { await sub.unsubscribe(); } catch (e) {   }
sub = null;
}


if (!sub && serverKey && pushMayResubscribe()) {
try {
sub = await pushWithTimeout(reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: serverKey }),
20000, tk('account.push.err.timeout'));
} catch (e) { sub = null; }
}
if (sub) { await sendSubscriptionToServer(sub); hidePushRestore(); }
else if (offer && cfg && cfg.available) offerPushRestore();
return sub;
} catch (e) {
return null; 
}
})().finally(() => { pushSyncRunning = null; pushLastAutoSync = Date.now(); });
return pushSyncRunning;
}




let pushRestoreOffered = false;
function hidePushRestore() {
const el = document.getElementById('pushRestoreBar');
if (el) el.remove();
}
function offerPushRestore() {
if (pushRestoreOffered || document.getElementById('pushRestoreBar')) return;
if (!pushAutoSyncEnabled || !pushWanted() || Notification.permission === 'denied') return;
pushRestoreOffered = true;
const bar = document.createElement('div');
bar.id = 'pushRestoreBar';
bar.setAttribute('role', 'status');
bar.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:270;padding:0 1rem calc(env(safe-area-inset-bottom, 0px) + 0.75rem);pointer-events:none;';
const inner = document.createElement('div');
inner.style.cssText = 'max-width:28rem;margin:0 auto;pointer-events:auto;display:flex;flex-wrap:wrap;align-items:center;gap:0.5rem 0.6rem;' +
'padding:0.75rem 0.9rem;border-radius:1rem;background:var(--c-pine);color:#fff;font-size:0.875rem;line-height:1.35;box-shadow:0 12px 32px -10px rgba(0,0,0,0.35);';
const text = document.createElement('span');
text.style.cssText = 'flex:1 1 12rem;min-width:0;';
text.textContent = '🔔 ' + tk('account.push.restore.text');
const btnOn = document.createElement('button');
btnOn.type = 'button';
btnOn.textContent = tk('account.push.restore.on');
btnOn.style.cssText = 'flex-shrink:0;border:0;border-radius:0.6rem;padding:0.45rem 0.8rem;background:#fff;color:var(--c-pine);font-weight:600;font-size:0.875rem;cursor:pointer;';
const btnLater = document.createElement('button');
btnLater.type = 'button';
btnLater.textContent = tk('account.push.restore.later');
btnLater.style.cssText = 'flex-shrink:0;border:1px solid rgba(255,255,255,0.55);border-radius:0.6rem;padding:0.4rem 0.7rem;background:transparent;color:#fff;font-size:0.875rem;cursor:pointer;';
btnOn.addEventListener('click', async () => {
btnOn.disabled = true;
btnLater.disabled = true;
text.textContent = tk('account.push.activating');
try {
await enablePushOnThisDevice();
pushLastError = '';
hidePushRestore();
} catch (e) {
text.textContent = (e && e.message) || tk('account.push.activateFailed');
btnOn.disabled = false;
btnLater.disabled = false;
}
});
btnLater.addEventListener('click', hidePushRestore);
inner.append(text, btnOn, btnLater);
bar.appendChild(inner);
document.body.appendChild(bar);
}

function syncPushSubscriptionSoon() {
if (!pushAutoSyncEnabled || !pb.authStore.isValid) return;
if (Date.now() - pushLastAutoSync < 10 * 60 * 1000) return;
pushLastAutoSync = Date.now();
syncPushSubscription();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncPushSubscriptionSoon(); });


try {
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('controllerchange', () => {
pushRegPromise = null;
if (!pushAutoSyncEnabled || !pb.authStore.isValid) return;
pushLastAutoSync = Date.now();
setTimeout(() => { syncPushSubscription({ offer: true }); }, 1500);
});
} catch (e) {   }
window.addEventListener('online', () => { pushLastAutoSync = 0; syncPushSubscriptionSoon(); });
function fillPushSettingsForm(st) {
document.getElementById('pushOptEvents').checked = !!st.events;
document.getElementById('pushOptLead').value = String(st.lead);
document.getElementById('pushOptDailySummary').checked = !!st.dailySummary;
document.getElementById('pushOptSummaryTime').value = st.summaryTime || '07:00';
document.getElementById('pushOptDailyHousehold').checked = st.dailyHousehold !== false;
document.getElementById('pushOptAssignments').checked = !!st.assignments;
document.getElementById('pushOptUnassigned').checked = !!st.unassigned;
document.getElementById('pushOptAllDone').checked = st.allDone !== false;
document.getElementById('pushOptKidTask').checked = st.kidTask !== false;
document.getElementById('pushOptKidAllDone').checked = st.kidAllDone !== false;
document.getElementById('pushOptBoardMe').checked = st.boardMe !== false;
document.getElementById('pushOptChat').checked = st.chat !== false;
document.getElementById('pushOptBoardAll').checked = st.boardAll !== false;
document.getElementById('pushOptBoardReplies').checked = st.boardReplies !== false;
document.getElementById('pushOptBoardReminder').checked = st.boardReminder !== false;
document.getElementById('pushOptPantry').checked = st.pantry !== false;
document.getElementById('pushOptUpdates').checked = st.updates !== false;

document.getElementById('pushUpdatesWrap').classList.toggle('hidden', !isCurrentUserAdmin());
document.getElementById('pushOptQuiet').checked = st.quiet === true;
document.getElementById('pushOptQuietFrom').value = st.quietFrom || '21:00';
document.getElementById('pushOptQuietTo').value = st.quietTo || '07:00';
['pushOptQuietFrom', 'pushOptQuietTo'].forEach(id => { document.getElementById(id).disabled = st.quiet !== true; });
document.getElementById('pushOptLead').disabled = !st.events;
document.getElementById('pushOptSummaryTime').disabled = !st.dailySummary;
document.getElementById('pushOptDailyHousehold').disabled = !st.dailySummary;
}
function readPushSettingsForm() {
return {
events: document.getElementById('pushOptEvents').checked,
lead: parseInt(document.getElementById('pushOptLead').value, 10),
dailySummary: document.getElementById('pushOptDailySummary').checked,
summaryTime: document.getElementById('pushOptSummaryTime').value || '07:00',
dailyHousehold: document.getElementById('pushOptDailyHousehold').checked,
assignments: document.getElementById('pushOptAssignments').checked,
unassigned: document.getElementById('pushOptUnassigned').checked,
animation: !(pushConfig && pushConfig.settings && pushConfig.settings.animation === false), 
allDone: document.getElementById('pushOptAllDone').checked,
kidTask: document.getElementById('pushOptKidTask').checked,
kidAllDone: document.getElementById('pushOptKidAllDone').checked,
boardMe: document.getElementById('pushOptBoardMe').checked,
chat: document.getElementById('pushOptChat').checked,
boardAll: document.getElementById('pushOptBoardAll').checked,
boardReplies: document.getElementById('pushOptBoardReplies').checked,
boardReminder: document.getElementById('pushOptBoardReminder').checked,
pantry: document.getElementById('pushOptPantry').checked,
updates: document.getElementById('pushOptUpdates').checked,
quiet: document.getElementById('pushOptQuiet').checked,
quietFrom: document.getElementById('pushOptQuietFrom').value || '21:00',
quietTo: document.getElementById('pushOptQuietTo').value || '07:00',
};
}
let pushRenderSeq = 0;
let pushRenderRetry = null;
async function renderPushSettings(knownSub) {


const seq = ++pushRenderSeq;
const stale = () => seq !== pushRenderSeq;
clearTimeout(pushRenderRetry);
const status = document.getElementById('pushStatus');
const who = document.getElementById('pushWhoText');
const enableBtn = document.getElementById('pushEnableBtn');
const disableBtn = document.getElementById('pushDisableBtn');
const testBtn = document.getElementById('pushTestBtn');
const box = document.getElementById('pushSettingsBox');
const iosHint = document.getElementById('pushIosHint');
const androidBrowserHint = document.getElementById('pushAndroidBrowserHint');
const androidBatteryHint = document.getElementById('pushAndroidBatteryHint');
[enableBtn, disableBtn, testBtn].forEach(b => b.classList.add('hidden'));
[androidBrowserHint, androidBatteryHint].forEach(el => el.classList.add('hidden'));
status.classList.remove('text-red-500');
updateAndroidInstallUi();
const me = currentMember();
who.textContent = me ? tk('account.push.who', { name: me.name }) : tk('account.push.notLinked');
let configOk = true;
try {
await loadPushConfig();
} catch (e) {
configOk = false;
}
if (stale()) return;
if (!configOk) {


const known = (pushConfig && pushConfig.settings) || cachedPushSettings();
if (known) { fillPushSettingsForm(known); box.classList.remove('hidden'); }
let sub = null;
if (pushSupported() && window.isSecureContext && Notification.permission !== 'denied') sub = knownSub || await currentPushSubscription();
if (stale()) return;
status.textContent = (sub ? tk('account.push.activeHere') + ' · ' : '') + tk('common.noConnection');
if (sub) { disableBtn.classList.remove('hidden'); testBtn.classList.remove('hidden'); }
else if (pushSupported() && window.isSecureContext) enableBtn.classList.remove('hidden');
pushRenderRetry = setTimeout(() => {
const card = document.getElementById('pushSection');
if (card && !card.classList.contains('hidden') && card.offsetParent !== null) renderPushSettings();
}, 4000);
return;
}
fillPushSettingsForm(pushConfig.settings || {});
box.classList.remove('hidden');
if (!pushConfig.available) {
status.textContent = tk('account.push.serverUnavailableDetail', { error: pushConfig.message || tk('common.unknownError') });
return;
}
if (!window.isSecureContext) {
status.textContent = tk('account.push.httpsOnly');
return;
}
if (!pushSupported()) {
const needsHomeScreen = isAppleMobile() && !isStandaloneApp();
iosHint.classList.toggle('hidden', !needsHomeScreen);
androidBrowserHint.classList.toggle('hidden', !isAndroidDevice());
status.textContent = tk(needsHomeScreen ? 'account.push.notYetPossible'
: (isAppleMobile() ? 'account.push.iosTooOld' : 'account.push.browserUnsupported'));
return;
}
iosHint.classList.add('hidden');
androidBatteryHint.classList.toggle('hidden', !isAndroidDevice());


let sub = knownSub || (Notification.permission !== 'denied' ? await currentPushSubscription() : null);
if (stale()) return;
let lostSub = false;
if (!sub && pushWanted() && pushMayResubscribe()) {

sub = await syncPushSubscription();
if (sub) { try { await loadPushConfig(); } catch (e) {   } }
else lostSub = true;
if (stale()) return;
}
if (sub) {


let serverErr = '';
try {
await sendSubscriptionToServer(sub);
await loadPushConfig();
} catch (e) {
serverErr = e.message || tk('common.unknownError');
}
if (stale()) return;
const others = Math.max(0, (pushConfig.devices || 0) - 1);
if (serverErr) {
status.textContent = tk('account.push.onButNotRegistered', { error: serverErr });
status.classList.add('text-red-500');
enableBtn.classList.remove('hidden');
disableBtn.classList.remove('hidden');
return;
}
if (pushLastError) {
status.textContent = pushLastError;
status.classList.add('text-red-500');
} else {
status.textContent = others ? tk('account.push.activeHereAndOthers', { n: others }) : tk('account.push.activeHere');
}
disableBtn.classList.remove('hidden');
testBtn.classList.remove('hidden');
return;
}
const others = Math.max(0, pushConfig.devices || 0);
if (Notification.permission === 'denied') {
status.textContent = tk(isAppleMobile() ? 'account.push.blockedIosReopen'
: (isAndroidDevice() ? 'account.push.blockedAndroidReopen' : 'account.push.blockedBrowserDevice'));
status.classList.add('text-red-500');
return;
}
if (pushLastError) {
status.textContent = pushLastError;
status.classList.add('text-red-500');
} else if (lostSub) {
status.textContent = tk('account.push.lostRegistration');
status.classList.add('text-red-500');
} else {
status.textContent = others ? tk('account.push.inactiveHereActiveOthers', { n: others }) : tk('account.push.inactiveHere');
}
enableBtn.classList.remove('hidden');
if (others) testBtn.classList.remove('hidden');
}
document.getElementById('pushEnableBtn').addEventListener('click', async () => {
const status = document.getElementById('pushStatus');
const btn = document.getElementById('pushEnableBtn');
btn.disabled = true;
status.classList.remove('text-red-500');
status.textContent = tk('account.push.activating');
try {
const sub = await enablePushOnThisDevice();
pushLastError = '';
await renderPushSettings(sub);
if (!pushLastError) {
status.classList.remove('text-red-500');
}
} catch (e) {
pushLastError = (e && e.message) || tk('account.push.activateFailed');
await renderPushSettings();
} finally {
btn.disabled = false;
}
});
document.getElementById('pushAndroidInstallBtn').addEventListener('click', async () => {
if (!pwaInstallPrompt) { updateAndroidInstallUi(); return; }
const p = pwaInstallPrompt;
pwaInstallPrompt = null;
try {
p.prompt();
await p.userChoice;
} catch (e) {   }
updateAndroidInstallUi();
});
document.getElementById('pushDisableBtn').addEventListener('click', async () => {
pushLastError = '';
await disablePushOnThisDevice();
renderPushSettings();
});
document.getElementById('pushTestBtn').addEventListener('click', async () => {
const status = document.getElementById('pushStatus');
const btn = document.getElementById('pushTestBtn');
btn.disabled = true;
status.classList.remove('text-red-500');
status.textContent = tk('account.push.testSending');
try {
let sub = await currentPushSubscription();

if (sub) await sendSubscriptionToServer(sub);
let r = null;
try {
r = await postJson('/api/pinn/push/test', {});
} catch (e) {

if (sub && /nicht mehr angemeldet|kein Ger\u00e4t angemeldet|neu aktivieren/i.test(e.message || '')) {
status.textContent = tk('account.push.reregistering');
try { await postJson('/api/pinn/push/subscription-delete', { endpoint: sub.endpoint }); } catch (e2) {   }
try { await sub.unsubscribe(); } catch (e2) {   }
sub = await enablePushOnThisDevice();
status.textContent = tk('account.push.testSending');
r = await postJson('/api/pinn/push/test', {});
} else {
throw e;
}
}
pushLastError = '';
status.textContent = tk('account.push.testSent', { n: r.sent }) +
(Array.isArray(r.errors) && r.errors.length ? ' ' + tk('account.push.testNote', { details: r.errors.join(' | ') }) : '');
} catch (e) {
status.textContent = e.message;
status.classList.add('text-red-500');
} finally {
btn.disabled = false;
}
});
let pushSettingsSaveTimer = null;
document.querySelectorAll('.push-opt').forEach(el => el.addEventListener('change', () => {
const st = readPushSettingsForm();
fillPushSettingsForm(st);
if (pushConfig) pushConfig.settings = { ...(pushConfig.settings || {}), ...st };
const info = document.getElementById('pushSettingsStatus');
clearTimeout(pushSettingsSaveTimer);
pushSettingsSaveTimer = setTimeout(async () => {
try {
const r = await postJson('/api/pinn/push/settings', { settings: st });
if (pushConfig) pushConfig.settings = r.settings;
cachePushSettings(r.settings || st);
info.textContent = tk('common.saved');
setTimeout(() => { info.textContent = ''; }, 1500);
} catch (e) {
info.textContent = e.message;
}
}, 400);
}));

(window.PINN_PARTS = window.PINN_PARTS || []).push('alerts');

;
/* js/apikeys.js */


(function (root) {
'use strict';
var KEYS = {};

var OPAQUE = ["data", "values", "settings", "manifest", "requires", "name", "text", "client", "style", "records", "meta",
"localStorage", "permissions"];
var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
var opaque = {};
OPAQUE.forEach(function (k) { opaque[k] = true; });

var FORMER = {};
Object.keys(KEYS).forEach(function (k) { (FORMER[KEYS[k]] = FORMER[KEYS[k]] || []).push(k); });
Object.keys(KEYS).forEach(function (k) { if (own(opaque, KEYS[k])) opaque[k] = true; });
function isList(v) { return Array.isArray(v); }

function isPlain(v) {
if (!v || typeof v !== 'object' || isList(v)) return false;
var p = Object.getPrototypeOf(v);
return p === Object.prototype || p === null;
}

function toNew(body) {
if (!body || typeof body !== 'object' || isList(body)) return body;
var out = {};
var keys = Object.keys(body);
keys.forEach(function (k) {
var n = own(KEYS, k) ? KEYS[k] : k;
if (n !== k && keys.indexOf(n) >= 0) return; 
out[n] = body[k];
});
return out;
}


function deepNew(v, depth) {
depth = depth || 0;
if (depth > 12) return v;
if (isList(v)) return v.map(function (x) { return deepNew(x, depth + 1); });
if (!isPlain(v)) return v;
var out = toNew(v);
Object.keys(out).forEach(function (k) { if (!own(opaque, k)) out[k] = deepNew(out[k], depth + 1); });
return out;
}



function formersOf(k, more) {
var list = own(FORMER, k) ? FORMER[k] : [];
if (more && own(more, k)) list = list.concat(isList(more[k]) ? more[k] : [more[k]]);
return list;
}

function withFormer(v, depth, more) {
depth = depth || 0;
if (depth > 12) return v;
if (isList(v)) return v.map(function (x) { return withFormer(x, depth + 1, more); });
if (!isPlain(v)) return v;
var out = {};
Object.keys(v).forEach(function (k) {
out[k] = own(opaque, k) ? v[k] : withFormer(v[k], depth + 1, more);
});
Object.keys(v).forEach(function (k) {
formersOf(k, more).forEach(function (f) { if (!own(out, f)) out[f] = out[k]; });
});
return out;
}


var reads = {};
function formerGetters(v, depth, more) {
depth = depth || 0;
if (depth > 12 || !v || typeof v !== 'object') return v;
if (isList(v)) { v.forEach(function (x) { formerGetters(x, depth + 1, more); }); return v; }
if (!isPlain(v)) return v;
Object.keys(v).forEach(function (k) {
if (!own(opaque, k)) formerGetters(v[k], depth + 1, more);
formersOf(k, more).forEach(function (f) {
if (own(v, f)) return;
try {
Object.defineProperty(v, f, {
configurable: true, enumerable: false,
get: function () { reads[f] = (reads[f] || 0) + 1; return v[k]; },
set: function (x) { v[k] = x; },
});
} catch (e) {   }
});
});
return v;
}

function key(k) { return own(KEYS, k) ? KEYS[k] : k; }
var api = { KEYS: KEYS, OPAQUE: OPAQUE, FORMER: FORMER, toNew: toNew, deepNew: deepNew, withFormer: withFormer, formerGetters: formerGetters,
key: key, reads: reads };
if (typeof module === 'object' && module && module.exports) module.exports = api;
else if (root) {
root.PINN_API_KEYS = api;
root.PINN_FORMER_READS = reads;

(root.PINN_PARTS = root.PINN_PARTS || []).push('apikeys');
}
})(typeof window !== 'undefined' ? window : this);

;
/* js/vocab.js */


(function (root) {
'use strict';
var VOCAB = {

noticeKind: {
'einkauf': 'shopping', 'einkauf-ab': 'shopping-done', 'einkauf-weg': 'shopping-removed',
'einkaufsliste': 'shopping-list', 'einkaufsliste-um': 'shopping-list-renamed', 'einkaufsliste-weg': 'shopping-list-removed',
'liste': 'list', 'liste-neu': 'list-new', 'liste-ab': 'list-done', 'liste-um': 'list-renamed', 'liste-weg': 'list-removed',
'essen': 'meal', 'rezept': 'recipe', 'aufgabe': 'task', 'aufgabe-ab': 'task-done', 'termin': 'event', 'vorrat': 'pantry',
'mitglied': 'member', 'notfallpass': 'emergency-pass', 'ausgabe': 'expense', 'ausgleich': 'settlement',
'fahrzeug-log': 'vehicle-log', 'vertrag': 'contract', 'fahrzeug': 'vehicle', 'dokument': 'document',
},

noticeTarget: { 'rezepte': 'recipes', 'vorrat': 'pantry', 'familie': 'family', 'aufgaben': 'tasks', 'kalender': 'calendar',
'dokumente': 'documents' },

noticeType: { 'einkauf': 'shopping', 'haushalt': 'household' },

finDocType: { 'vertrag': 'contract', 'rechnung': 'invoice', 'beleg': 'receipt', 'kuendigung': 'cancellation',
'bestaetigung': 'confirmation', 'schreiben': 'letter', 'fzschein': 'registration', 'hubericht': 'inspection',
'werkstatt': 'workshop', 'garantie': 'warranty', 'sonstiges': 'other' },

refPrefix: { 'vertrag': 'contract', 'ausgabe': 'expense', 'spar': 'position', 'kind': 'child', 'fahrzeug': 'vehicle',
'haus': 'home' }, 

finCategory: { 'lebensmittel': 'groceries', 'drogerie': 'drugstore', 'baumarkt': 'diy', 'haushalt': 'household',
'kleidung': 'clothing', 'gesundheit': 'health', 'mobilitaet': 'transport', 'essen_gehen': 'dining_out',
'freizeit': 'leisure', 'kinder': 'children', 'geschenke': 'gifts', 'abos': 'subscriptions', 'versicherungen': 'insurance',
'sparen': 'savings', 'einkommen': 'income', 'sonstiges': 'other', 'ausgleich': 'settlement' },

contractCategory: { 'versicherung': 'insurance', 'energie': 'energy', 'mobilfunk': 'mobile', 'wohnen': 'housing',
'auto': 'car', 'freizeit': 'leisure', 'kredit': 'loans', 'zeitung': 'press', 'abgaben': 'taxes', 'sonstiges': 'other' },

docCategory: { 'gesundheit': 'health', 'kaufbelege': 'purchases', 'ausweise': 'ids', 'versicherungen': 'insurance',
'wohnen': 'housing', 'fahrzeuge': 'vehicles', 'arbeit': 'work', 'steuern': 'taxes', 'schule': 'school',
'anleitungen': 'manuals', 'haustiere': 'pets', 'sonstiges': 'other' },
docFields: { 'kauf': 'purchase', 'ablauf': 'expiry' },

goalKind: { 'aktie': 'share', 'fonds': 'fund', 'derivat': 'derivative', 'anleihe': 'bond', 'wertpapier': 'security',
'ziel': 'goal' },
depotId: { 'haupt': 'main' },

rewardType: { 'geld': 'money', 'medien': 'screen', 'wunsch': 'wish' },
starKind: { 'tausch': 'exchange' },

kidPeriod: { 'ganztags': 'allday', 'morgens': 'morning', 'mittags': 'midday', 'nachmittags': 'afternoon', 'abends': 'evening',
'nacht': 'night' },
starState: { 'offen': 'open', 'nein': 'declined' },

tagPrefix: { 'aufgabe': 'task', 'aufgabe-erinnerung': 'task-reminder', 'termin': 'event', 'zuweisung': 'assignment',
'kind': 'child', 'kind-alle': 'child-all', 'alle-erledigt': 'all-done', 'tagesuebersicht': 'daily', 'muell': 'waste',
'einkauf': 'shopping', 'belohnung': 'reward', 'vertrag': 'contract', 'dokument': 'document', 'ausgleich': 'settlement',
'kasse': 'fund', 'geburtstag': 'birthday', 'ausblick-woche': 'outlook-week', 'ausblick-monat': 'outlook-month',
'ausblick': 'outlook', 'ausblick-jahr': 'outlook-year', 'vorrat': 'pantry', 'vorrat-ablauf': 'pantry-expiry', 'packliste': 'packing-list', 'sicherheit': 'security',

'abstimmung': 'poll', 'ausleihe': 'loan', 'gesundheit': 'health', 'pinnwand': 'board', 'pinnwand-antwort': 'board-reply',
'pinnwand-reaktion': 'board-reaction', 'pinnwand-stimme': 'board-vote', 'pinnwand-erinnerung': 'board-reminder',
'ortung': 'location', 'ortung-teilen': 'location-share', 'ortung-unterwegs': 'location-way', 'ortung-einmal': 'location-once',
'laden': 'shop', 'wobistdu': 'whereareyou', 'haustiere': 'pets', 'futter': 'feeder' },

linkParam: { 'aufgabe': 'task', 'termin': 'event', 'familie': 'family', 'ausblick': 'outlook', 'wobistdu': 'whereAreYou',
'seite': 'page', 'kasse': 'fund', 'heimweg': 'wayHome', 'liste': 'list', 'hinweise': 'notices', 'hinweis': 'note',
'vorrat': 'pantry', 'vertrag': 'contract', 'sterne': 'stars', 'protokoll': 'log', 'packliste': 'packingList',
'titel': 'title', 'dokument': 'document', 'geburtstag': 'birthday', 'konto': 'account', 'grund': 'reason',
'privat': 'personal', 'ausgabe': 'expense', 'rezept': 'recipe', 'mitglied': 'member', 'fahrzeug': 'vehicle',
'von': 'from', 'bis': 'until', 'ort': 'place', 'art': 'kind', 'schluessel': 'key', 'urlaub': 'trip', 'wetter': 'weather',
'essen': 'meals', 'listen': 'lists', 'einkauf': 'shopping',

'abstimmung': 'poll', 'leihe': 'loan', 'gesundheit': 'health', 'pinnwand': 'board', 'haustier': 'pet' },


outlookLink: { 'woche': 'week', 'monat': 'month', 'jahr': 'year' }, 
pantryLink: { 'ablauf': 'expiry' },

healthLink: { 'trinken': 'drink', 'medikamente': 'meds', 'haende': 'hands', 'sonne': 'sun', 'schlaf': 'bed', 'geschlafen': 'slept',
'obst': 'fruit', 'zecken': 'tick', 'vorsorge': 'checkup' },
googleLink: { 'verbunden': 'connected', 'fehler': 'error' },

gradient: { 'morgen': 'dawn', 'sonne': 'sun', 'lavendel': 'lavender', 'minze': 'mint', 'wald': 'forest', 'meer': 'sea',
'abend': 'evening', 'nacht': 'night' },

wasteKind: { 'restmuell': 'general', 'biomuell': 'organic', 'papier': 'paper', 'gelbersack': 'recycling', 'glas': 'glass' },

weekday: { 'so': 'sun', 'mo': 'mon', 'di': 'tue', 'mi': 'wed', 'do': 'thu', 'fr': 'fri', 'sa': 'sat' },

rotate: { 'reihum': 'round_robin' },


listTemplate: { 'sommer': 'summer', 'kurztrip': 'citytrip', 'haustier': 'pet', 'krankenhaus': 'hospital', 'geburt': 'birth', 'kindergeburtstag': 'kidsbirthday', 'wickeltasche': 'changingbag', 'wandern': 'hiking', 'schwimmbad': 'swimming', 'geschaeftsreise': 'business', 'weihnachten': 'christmas', 'geburtstag': 'birthday', 'ostern': 'easter', 'muttertag': 'mothersday', 'vatertag': 'fathersday', 'hochzeit': 'wedding', 'einschulung': 'enrolment', 'ideen': 'ideas', 'wunsch': 'wish', 'wunsch_xmas': 'wish_xmas', 'wunsch_geb': 'wish_birthday', 'umzug': 'moving', 'schulstart': 'schoolstart', 'hauscheck': 'housecheck', 'ausfluege': 'trips', 'filme': 'films', 'buecher': 'books', 'reiseziele': 'destinations', 'urlaub': 'holiday' },
giftStatus: { 'idee': 'idea', 'besorgt': 'bought', 'verpackt': 'wrapped', 'verschenkt': 'given' },
organDonor: { 'ja': 'yes', 'nein': 'no', 'teilweise': 'partial' },
listType: { 'einkauf': 'shopping', 'leihe': 'loans' }, 

mealType: { 'fruehstueck': 'breakfast', 'mittag': 'lunch', 'abend': 'dinner' },

pantryCategory: { 'obst_gemuese': 'fruit_veg', 'milch': 'dairy', 'fleisch_fisch': 'meat_fish', 'brot': 'bread',
'nudeln_reis': 'pasta_rice', 'konserven': 'canned', 'backen': 'baking', 'gewuerze': 'spices', 'fruehstueck': 'breakfast',
'suesses': 'sweets', 'getraenke': 'drinks', 'tiefkuehl': 'frozen', 'drogerie': 'toiletries', 'haushalt': 'household',
'sonstiges': 'other' },

pantryLocation: { 'kuehlschrank': 'fridge', 'gefrierschrank': 'freezer', 'vorratsschrank': 'cupboard', 'keller': 'cellar',
'bad': 'bathroom', 'sonstiges': 'other' },

store: { 'apotheke': 'pharmacy', 'baecker': 'bakery', 'metzger': 'butcher', 'markt': 'market', 'getraenke': 'drinks_market',
'eigener': 'custom' },

shoppingList: { 'essensplanung': 'meal_planning' },

householdType: { 'familie': 'family', 'wg': 'shared_flat' },



maintenance: { 'sichern': 'backup', 'wiederherstellen': 'restore', 'wartet': 'waiting', 'laeuft': 'running',
'fertig': 'done', 'fehler': 'error', 'warten': 'wait', 'entpacken': 'unpack', 'stoppen': 'stop',
'einspielen': 'apply', 'starten': 'launch', 'laden': 'download', 'installieren': 'install', 'neustart': 'restart',
'manuell': 'manual', 'vor-update': 'pre-update', 'vor-wiederherstellung': 'pre-restore', 'alles': 'all',
'daten': 'data', 'taeglich': 'daily', 'woechentlich': 'weekly', 'keine': 'none', 'gestartet': 'started' },


errorCode: { 'fehler': 'error', 'rechte': 'rights', 'bestaetigen': 'confirm', 'netz': 'network',
'startpasswort': 'start_password', 'fehlt': 'missing', 'ungueltig': 'invalid', 'ip_fehlt': 'ip_missing',
'ko': 'rejected', 'gesperrt': 'blocked', 'aus': 'unreachable', 'unbekannt': 'unknown', 'ordner': 'folder',
'ordner_fehlt': 'folder_missing', 'ordner_schreibschutz': 'folder_read_only', 'beschaeftigt': 'busy',
'wartung': 'maintenance', 'datei': 'file', 'aktuell': 'up_to_date', 'speichern': 'save', 'zeit': 'time',
'rhythmus': 'rhythm', 'profil': 'profile', 'rolle': 'role', 'an': 'still_on', 'pfad': 'path',
'pruefsumme': 'checksum', 'gross': 'too_large', 'basisFehlt': 'base_missing', 'keineSicherung': 'no_backup',
'abhaengig': 'needs_bases', 'gebraucht': 'needed_by', 
'keine': 'none', 'familie': 'family', 'sammlung': 'collection', 'datensatz': 'record', 'privat': 'private',
'abbruch': 'aborted', 'defekt': 'corrupt', 'sichern': 'backup', 'entpacken': 'unpack', 'laden': 'download',
'paket': 'package', 'installieren': 'install', 'hauptadmin': 'main_admin', 'alt': 'old' },

setup: { 'keiner': 'none', 'geraet': 'device', 'ja': 'yes', 'einrichtung': 'setup', 'fehlt': 'missing',
'schreibgeschuetzt': 'read_only' },

settingsGroup: { 'profil': 'profile', 'aussehen': 'appearance', 'mitteilungen': 'notifications', 'familie': 'family',
'alltag': 'everyday', 'haus': 'tech', 'verwaltung': 'admin', 'hilfe': 'help', 'weitere': 'more' },


calendarTarget: { 'ich': 'me', 'familie': 'family' },


view: { 'uebersicht': 'overview', 'termine': 'calendar', 'rezepte': 'recipes', 'vorrat': 'pantry', 'einkauf': 'lists',
'aufgaben': 'tasks', 'haushalt': 'household', 'finanzen': 'finance', 'dokumente': 'documents', 'familie': 'family',
'einstellungen': 'settings', 'konto': 'account',

'pinnwand': 'board', 'fahrzeuge': 'vehicles', 'dienste': 'shifts', 'haus': 'home' },



addon: { 'abstimmung': 'polls', 'ausleihe': 'lending', 'dienstplan': 'shifts', 'fahrzeuge': 'vehicles',
'gesundheit': 'health', 'haustiere': 'pets', 'kinder': 'kids', 'ortung': 'location', 'pinnwand': 'board',
'rueckblick': 'review', 'schule': 'school', 'sicherheit': 'security', 'sprache': 'voice', 'zuhause': 'home' },


famTab: { 'schule': 'school', 'tiere': 'pets', 'ortung': 'location', 'gesundheit': 'health', 'notfall': 'health' },


tile: { 'wetter': 'weather', 'geburtstage': 'birthdays', 'familie': 'family', 'vertraege': 'contracts', 'kalender': 'calendar',
'essen': 'meals', 'aufgaben': 'tasks', 'pinnwand': 'board.board', 'sicherheit': 'security.status' },

finTab: { 'ausgaben': 'expenses', 'sparen': 'savings', 'taschengeld': 'allowance', 'vertraege': 'contracts' },

shortcut: { 'einkauf': 'shopping', 'aufgabe': 'task', 'termin': 'event', 'kochen': 'cook', 'putzplan': 'cleaning',
'vorrat': 'pantry', 'ausgabe': 'expense', 'einnahme': 'income', 'finanzen': 'finance',

'zettel': 'board.note', 'trinken': 'health.drink', 'haende': 'health.hands', 'medikamente': 'health.meds',
'unterwegs': 'location.way', 'dienstplan': 'shifts.app', 'pflanzen': 'home.plants', 'haustier': 'pets.pet' },

darkAuto: { 'aus': 'off', 'zeit': 'time', 'sonne': 'sun' },

schoolType: { 'schule': 'school', 'kita': 'daycare', 'hort': 'afterschool', 'kurs': 'course' },
letterAction: { 'unterschreiben': 'sign', 'bezahlen': 'pay', 'mitbringen': 'bring', 'anmelden': 'register', 'lesen': 'read' },

vehicleKind: { 'auto': 'car', 'motorrad': 'motorcycle', 'wohnmobil': 'camper', 'anhaenger': 'trailer', 'fahrrad': 'bicycle' },
vehicleDrive: { 'benzin': 'petrol', 'elektro': 'electric', 'wasserstoff': 'hydrogen' },
vehicleFuel: { 'benzin': 'petrol', 'strom': 'electricity' },
vehicleLogType: { 'tanken': 'refuel', 'laden': 'charge', 'wartung': 'service', 'reparatur': 'repair', 'reifen': 'tires',
'pflege': 'care', 'parken': 'parking', 'zubehoer': 'accessories', 'sonstiges': 'other' },
tireMode: { 'wechsel': 'seasonal', 'ganzjahr': 'allseason', 'keine': 'none' },
tireSeason: { 'sommer': 'summer', 'ganzjahr': 'allseason' },
huResult: { 'ohne M\u00e4ngel': 'none', 'geringe M\u00e4ngel': 'minor', 'erhebliche M\u00e4ngel': 'major' },

petSpecies: { 'hund': 'dog', 'katze': 'cat', 'kaninchen': 'rabbit', 'meerschweinchen': 'guinea_pig', 'vogel': 'bird',
'fisch': 'fish', 'reptil': 'reptile', 'pferd': 'horse', 'sonstiges': 'other' },
petCare: { 'impfung': 'vaccination', 'wurmkur': 'deworming', 'parasiten': 'parasites', 'tierarzt': 'vet', 'medikament': 'medication',
'zahn': 'teeth', 'krallen': 'claws', 'pflege': 'grooming', 'reinigung': 'cleaning', 'sonstiges': 'other' },
petLogKind: { 'gassi': 'walk', 'futter': 'feed', 'notiz': 'note', 'vorsorge': 'care' },
petSex: { 'w': 'f' },



homeMode: { 'miete': 'rent', 'eigentum': 'owned', 'vermietet': 'let' },
homeType: { 'wohnung': 'flat', 'haus': 'house', 'reihenhaus': 'terraced', 'mfh': 'apartment_building', 'zimmer': 'room' },
homeHeating: { 'oel': 'oil', 'fernwaerme': 'district', 'waermepumpe': 'heat_pump', 'strom': 'electricity', 'sonstige': 'other' },
homeFix: { 'nk': 'utilities', 'stellplatz': 'parking', 'hausgeld': 'service_charge', 'grundsteuer': 'property_tax',
'abgaben': 'levies', 'gebaeude': 'building_insurance', 'let_nk': 'let_utilities' },
homeRentKind: { 'staffel': 'graduated' },
homeLogType: { 'moebel': 'furniture', 'geraet': 'appliance', 'boden': 'floor', 'handwerker': 'tradesman', 'reparatur': 'repair',
'garten': 'garden', 'nebenkosten': 'service_charges', 'energie': 'energy', 'steuer': 'tax', 'versicherung': 'insurance',
'sonstiges': 'other' },
homeDefectStatus: { 'offen': 'open', 'gemeldet': 'reported', 'behoben': 'fixed' },
homeSeverity: { 'klein': 'minor', 'mittel': 'medium', 'gross': 'major' },
homeProjectStatus: { 'idee': 'idea', 'geplant': 'planned', 'laufend': 'running', 'fertig': 'done' },
homeProjectArea: { 'dach': 'roof', 'fassade': 'facade', 'fenster': 'windows', 'heizung': 'heating', 'bad': 'bathroom',
'kueche': 'kitchen', 'elektrik': 'electrics', 'boden': 'floor', 'waende': 'walls', 'keller': 'cellar', 'garten': 'garden',
'sonstiges': 'other' },
homeMeterType: { 'strom': 'electricity', 'wasser': 'water', 'warmwasser': 'hot_water', 'waerme': 'heat',
'heizstrom': 'heating_electricity' },
homeReadingSource: { 'hand': 'manual', 'ki': 'ai' },
homeModule: { 'uebersicht': 'overview', 'maengel': 'defects', 'kosten': 'costs', 'zaehler': 'meters', 'wartung': 'maintenance',
'garten': 'garden', 'schluessel': 'keys' },
homePlantPlace: { 'innen': 'indoor', 'balkon': 'balcony', 'garten': 'garden' },
homePlantTemplate: { 'gruen': 'green', 'orchidee': 'orchid', 'kaktus': 'cactus', 'kraeuter': 'herbs', 'balkon': 'balcony',
'kuebel': 'tub', 'tomate': 'tomato', 'beet': 'bed', 'jung': 'young_tree', 'rasen': 'lawn', 'maehen': 'mow' },
homeMaintTemplate: { 'rauchmelder': 'smoke_alarm', 'entlueften': 'bleed_radiators', 'heizwartung': 'heating_service',
'dachrinne': 'gutter', 'dunstabzug': 'cooker_hood', 'lueftung': 'ventilation', 'wasserfilter': 'water_filter', 'abfluss': 'drain',
'waschmaschine': 'washing_machine', 'kuehlschrank': 'fridge', 'fi': 'rcd', 'aussenwasser': 'outdoor_tap', 'fugen': 'joints',
'fenster': 'windows', 'feuerloescher': 'fire_extinguisher', 'zaehler': 'meters', 'g_obstbaum': 'g_fruit_trees', 'g_beete': 'g_beds',
'g_vertikutieren': 'g_scarify', 'g_rasenduenger': 'g_lawn_feed', 'g_teich': 'g_pond', 'g_balkon': 'g_balcony', 'g_hecke': 'g_hedge',
'g_kuebel': 'g_tubs', 'g_laub': 'g_leaves', 'g_moebel': 'g_furniture', 'g_maeher': 'g_mower', 'g_regentonne': 'g_rain_barrel' },

smartType: { 'sauger': 'vacuum', 'maeher': 'mower', 'bewaesserung': 'watering', 'futter': 'feeder', 'licht': 'light',
'steckdose': 'plug', 'lautsprecher': 'speaker', 'sonstiges': 'other' },


contractAuto: { 'haus-miete': 'home-rent', 'haus-kredit': 'home-loan', 'haus-gebaeude': 'home-building',
'haus-hausgeld': 'home-service-charge', 'haus-grundsteuer': 'home-property-tax', 'haus-abgaben': 'home-levies',
'fz-steuer': 'vehicle-tax' },
};

var PREFIXED = { contractAuto: true };

var DOTTED = { tile: true, shortcut: true };



var SMART = { children: { auto: { keys: { 'abhaken': 'tickOff' } } } };
var AREA = {
trashBins: { each: { values: { wasteType: 'wasteKind', rotate: 'rotate' },
children: { smart: SMART, schedule: { values: { weekdays: 'weekday' } } } } },
roomSchedules: { each: { values: { rotate: 'rotate', weekdays: 'weekday' }, children: { smart: SMART } } },
houseMaintenance: { each: { values: { rotate: 'rotate', tpl: 'homeMaintTemplate' }, children: { smart: SMART } } },
familyLists: { each: { values: { type: 'listType' },
children: { trip: { children: { place: { keys: { 'titel': 'title', 'zusatz': 'addition', 'land': 'country' } } } },
items: { each: { values: { status: 'giftStatus' } } } } } },
emergencyPasses: { each: { values: { organDonor: 'organDonor' } } },
listTemplates: { each: { values: { type: 'listType' } } },
mealPlan: { each: { values: { mealType: 'mealType' } } },
recipes: { each: { keys: { 'quelle': 'source', 'oeffentlich': 'public' }, children: { source: { keys: { 'familie': 'family', 'datei': 'file' } } } } },
pantryItems: { each: { values: { category: 'pantryCategory', location: 'pantryLocation' } } },
pantryCategories: { each: { values: { id: 'pantryCategory' } } },
pantryLocations: { each: { values: { id: 'pantryLocation' } } },
shoppingItems: { each: { values: { cat: 'pantryCategory', listId: 'shoppingList' } } },
shoppingHistory: { each: { values: { cat: 'pantryCategory' } } }, 
shoppingCategoryOrder: { list: 'pantryCategory' },
shoppingLists: { each: { keys: { 'kasse': 'fund' }, values: { store: 'store' } } },
shoppingIngredientRules: { each: { values: { preset: 'store' } } },
shoppingMealTarget: { values: { listId: 'shoppingList' } },
shoppingListOrder: { list: 'shoppingList' },
shoppingPlans: { each: { values: { listIds: 'shoppingList' },
children: { auto: { keys: { 'zeit': 'time', 'wer': 'who', 'minuten': 'minutes', 'listen': 'lists' }, values: { lists: 'shoppingList' } } } } }, 

schoolProfiles: { each: { values: { type: 'schoolType' } } },
schoolLetters: { each: { values: { action: 'letterAction' } } },

pets: { each: { values: { species: 'petSpecies', sex: 'petSex' }, children: { care: { each: { values: { type: 'petCare' } } } } } },
petLog: { each: { values: { kind: 'petLogKind' } } },

members: { each: { children: {
kid: { keys: { 'sonne': 'sunset' }, children: {
times: { keys: { 'morgens': 'morning', 'mittags': 'midday', 'nachmittags': 'afternoon', 'abends': 'evening',
'nacht': 'night' } },
tasks: { each: { values: { period: 'kidPeriod' } } },
stars: { children: { rewards: { each: { values: { type: 'rewardType' } } } } } } },
kidStarLog: { each: { values: { k: 'starKind', s: 'starState', typ: 'rewardType' } } },
kidStarBase: { keys: { 'bis': 'until' } } } } },

smartDevices: { each: { values: { type: 'smartType' } } },
documentCategories: { each: { values: { id: 'docCategory', fields: 'docFields' } } },

guestHiddenViews: { list: 'view' },
defaultViewScopeDesktop: { value: 'view' },
defaultViewScopeMobile: { value: 'view' },
};

var FUND = {
categories: { each: { values: { id: 'finCategory' } } },
recurring: { each: { values: { category: 'finCategory', link: 'ref', homeFix: 'homeFix' } } },
listCategories: { each: { value: 'finCategory' } },
contractCategories: { each: { values: { id: 'contractCategory', finCat: 'finCategory' } } },
contracts: { each: { keys: { 'fixkosten': 'fixedCosts' }, values: { category: 'contractCategory', auto: 'contractAuto' } } },
contractAutoSkip: { list: 'contractAuto' },
depots: { each: { values: { id: 'depotId' } } },
savingsGoals: { each: { values: { kind: 'goalKind', depot: 'depotId' } } },

vehicles: { each: { values: { kind: 'vehicleKind', drive: 'vehicleDrive' },
children: { tires: { values: { mode: 'tireMode', mounted: 'tireSeason' }, children: { sets: { keys: { 'sommer': 'summer', 'ganzjahr': 'allseason' } } } } } } },
vehicleLog: { each: { values: { type: 'vehicleLogType', fuel: 'vehicleFuel', huResult: 'huResult', tireSwitch: 'tireSeason' } } },

homes: { each: { values: { mode: 'homeMode', type: 'homeType', heating: 'homeHeating', modules: 'homeModule' },
children: { fix: { keys: VOCAB.homeFix }, rent: { values: { kind: 'homeRentKind' } } } } },
homeLog: { each: { values: { type: 'homeLogType' } } },
homeDefects: { each: { values: { status: 'homeDefectStatus', severity: 'homeSeverity' } } },
homeProjects: { each: { values: { status: 'homeProjectStatus', area: 'homeProjectArea' } } },
homeMeters: { each: { values: { type: 'homeMeterType' } } },
homeReadings: { each: { values: { source: 'homeReadingSource' } } },
homePlants: { each: { values: { place: 'homePlantPlace', tpl: 'homePlantTemplate' } } },
};

var DESIGN = {
keys: { 'sprache': 'language', 'land': 'country', 'waehrung': 'currency', 'zahlen': 'numbers',
'temperatur': 'temperature', 'tempEinheit': 'tempUnit', 'laenge': 'length', 'laengeEinheit': 'lengthUnit',
'masse': 'mass', 'masseEinheit': 'massUnit', 'geldSym': 'moneySymbol', 'geldVorne': 'moneyBefore',
'geldDez': 'moneyDecimal', 'geldTsd': 'moneyGroup', 'geldNk': 'moneyDigits', 'notrufPolizei': 'emergencyPolice',
'notrufRettung': 'emergencyRescue', 'notrufFeuer': 'emergencyFire' },
values: { darkAuto: 'darkAuto', nbItems: 'view', ovOrder: 'tile', ovHidden: 'tile', ovShortcuts: 'shortcut',
defaultViewScopeDesktop: 'view', defaultViewScopeMobile: 'view' },
};

var LINK_VALUES = { outlook: 'outlookLink', pantry: 'pantryLink', google: 'googleLink', page: 'view', health: 'healthLink' };
function own(map, k) { return !!map && Object.prototype.hasOwnProperty.call(map, k); }
function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
var INVERSE = {};
Object.keys(VOCAB).forEach(function (kind) {
var m = VOCAB[kind], inv = {};
Object.keys(m).forEach(function (k) { inv[m[k]] = k; });
INVERSE[kind] = inv;
});
function value(kind, v) {
if (kind === 'ref') return ref(v);
if (own(PREFIXED, kind)) return prefixed(VOCAB[kind], v);
var m = VOCAB[kind];
if (typeof v === 'string' && own(m, v)) return m[v];
return own(DOTTED, kind) ? dotted(VOCAB.addon, v) : v;
}
function former(kind, v) {
if (kind === 'ref') return formerRef(v);
if (own(PREFIXED, kind)) return prefixed(INVERSE[kind], v);
var m = INVERSE[kind];
if (typeof v === 'string' && own(m, v)) return m[v];
return own(DOTTED, kind) ? dotted(INVERSE.addon, v) : v;
}
function changed(kind, v) {
if (kind === 'ref') return ref(v) !== v;
if (own(PREFIXED, kind) || own(DOTTED, kind)) return value(kind, v) !== v;
return typeof v === 'string' && own(VOCAB[kind], v);
}

function dotted(map, s) {
if (typeof s !== 'string') return s;
var i = s.indexOf('.');
return i > 0 && own(map, s.slice(0, i)) ? map[s.slice(0, i)] + s.slice(i) : s;
}

function prefixed(map, s) {
if (typeof s !== 'string') return s;
var i = s.indexOf(':');
return i > 0 && own(map, s.slice(0, i)) ? map[s.slice(0, i)] + s.slice(i) : s;
}

function both(kind, v) {
var n = value(kind, v), f = former(kind, n);
return f !== n ? [n, f] : [n];
}
function ref(s) {
if (typeof s !== 'string') return s;
var i = s.indexOf(':');
return i > 0 ? value('refPrefix', s.slice(0, i)) + s.slice(i) : s;
}
function formerRef(s) {
if (typeof s !== 'string') return s;
var i = s.indexOf(':');
return i > 0 ? former('refPrefix', s.slice(0, i)) + s.slice(i) : s;
}

function convert(spec, src, dir) {
if (!spec || src === null || src === undefined) return src;
var map = dir === 'new' ? value : former;
if (spec.value) return map(spec.value, src);
if (spec.list) {
if (!Array.isArray(src)) return src;
var outL = null;
src.forEach(function (x, i) { var y = map(spec.list, x); if (y !== x) { outL = outL || src.slice(); outL[i] = y; } });
return outL || src;
}
if (spec.each) {
if (Array.isArray(src)) {
var outA = null;
src.forEach(function (x, i) { var y = convert(spec.each, x, dir); if (y !== x) { outA = outA || src.slice(); outA[i] = y; } });
return outA || src;
}
if (!isObj(src)) return src;
var outE = null;
Object.keys(src).forEach(function (k) { var y = convert(spec.each, src[k], dir); if (y !== src[k]) { outE = outE || copy(src); outE[k] = y; } });
return outE || src;
}
if (!isObj(src)) return src;
var out = null;
var keys = spec.keys || {};
Object.keys(keys).forEach(function (oldK) {
var newK = keys[oldK];
var from = dir === 'new' ? oldK : newK, to = dir === 'new' ? newK : oldK;
if (!visible(src, from)) return;
out = out || copy(src);
if (!visible(out, to)) { var v = out[from]; delete out[to]; out[to] = v; } 
delete out[from];

if (dir === 'new') formerGetter(out, from, to);
});
var cur = out || src;

var nameOf = function (f) {
if (dir === 'new') return f;
for (var o in keys) if (own(keys, o) && keys[o] === f) return o;
return f;
};
var values = spec.values || {};
Object.keys(values).forEach(function (f0) {
var f = nameOf(f0);
if (!visible(cur, f)) return;
var y = Array.isArray(cur[f]) ? convert({ list: values[f0] }, cur[f], dir) : map(values[f0], cur[f]);
if (y !== cur[f]) { out = out || copy(src); cur = out; out[f] = y; }
});
var children = spec.children || {};
Object.keys(children).forEach(function (f0) {
var f = nameOf(f0);
if (!visible(cur, f)) return;
var y = convert(children[f0], cur[f], dir);
if (y !== cur[f]) { out = out || copy(src); cur = out; out[f] = y; }
});
return out || src;
}
function copy(o) {
var c = {};
Object.keys(o).forEach(function (k) { c[k] = o[k]; });

Object.getOwnPropertyNames(o).forEach(function (k) {
if (Object.prototype.propertyIsEnumerable.call(o, k)) return;
var d = Object.getOwnPropertyDescriptor(o, k);
if (d && d.get) { try { Object.defineProperty(c, k, d); } catch (e) {   } }
});
return c;
}

function visible(o, k) { return !!o && Object.prototype.propertyIsEnumerable.call(o, k); }
function formerGetter(o, from, to) {
try {
Object.defineProperty(o, from, { configurable: true, enumerable: false,
get: function () { return this[to]; }, set: function (v) { this[to] = v; } });
} catch (e) {   }
}
function areaToNew(key, v) { return own(AREA, key) ? convert(AREA[key], v, 'new') : v; }
function areaToFormer(key, v) { return own(AREA, key) ? convert(AREA[key], v, 'former') : v; }
function areaData(data, dir) {
if (!isObj(data)) return data;
var out = null;
Object.keys(data).forEach(function (k) {
if (!own(AREA, k)) return;
var y = convert(AREA[k], data[k], dir);
if (y !== data[k]) { out = out || copy(data); out[k] = y; }
});
return out || data;
}


function attach(spec, v) {
if (!spec || !v || typeof v !== 'object') return;
if (spec.each) {
if (Array.isArray(v)) v.forEach(function (x) { attach(spec.each, x); });
else Object.keys(v).forEach(function (k) { attach(spec.each, v[k]); });
return;
}
if (Array.isArray(v)) return;
var keys = spec.keys || {};
Object.keys(keys).forEach(function (o) { if (visible(v, keys[o]) && !own(v, o)) formerGetter(v, o, keys[o]); });
var children = spec.children || {};
Object.keys(children).forEach(function (f) { if (visible(v, f)) attach(children[f], v[f]); });
}
function formerGetters(data) {
if (!isObj(data)) return data;
Object.keys(data).forEach(function (k) { if (own(AREA, k)) attach(AREA[k], data[k]); });
return data;
}
function areaDataToNew(data) { return areaData(data, 'new'); }

function designToNew(values) { return isObj(values) ? convert(DESIGN, values, 'new') : values; }
function designToFormer(values) { return isObj(values) ? convert(DESIGN, values, 'former') : values; }

function designGetters(values) { if (isObj(values)) attach(DESIGN, values); return values; }
function areaDataToFormer(data) { return areaData(data, 'former'); }

function fundData(data, dir) {
if (!isObj(data)) return data;
var out = null;
Object.keys(FUND).forEach(function (k) {
if (!visible(data, k)) return;
var y = convert(FUND[k], data[k], dir);
if (y !== data[k]) { out = out || copy(data); out[k] = y; }
});
return out || data;
}
function fundDataToNew(data) { return fundData(data, 'new'); }
function fundDataToFormer(data) { return fundData(data, 'former'); }

function expense(e, dir) {
if (!isObj(e)) return e;
var map = dir === 'new' ? value : former;
var out = null;
['category', 'link', 'reference'].forEach(function (k) {
if (!visible(e, k)) return;
var y = map(k === 'category' ? 'finCategory' : 'ref', e[k]);
if (y !== e[k]) { out = out || copy(e); out[k] = y; }
});
return out || e;
}
function expenseToNew(e) { return expense(e, 'new'); }
function expenseToFormer(e) { return expense(e, 'former'); }

function tagWith(t, kind) {
if (typeof t !== 'string' || !t) return t;
var m = VOCAB[kind];
if (own(m, t)) return m[t];
var best = '';
Object.keys(m).forEach(function (p) { if (t.indexOf(p + '-') === 0 && p.length > best.length) best = p; });
return best ? m[best] + t.slice(best.length) : t;
}
function tag(t) { return tagWith(t, 'tagPrefix'); }
function formerTag(t) {
if (typeof t !== 'string' || !t) return t;
var m = INVERSE.tagPrefix;
if (own(m, t)) return m[t];
var best = '';
Object.keys(m).forEach(function (p) { if (t.indexOf(p + '-') === 0 && p.length > best.length) best = p; });
return best ? m[best] + t.slice(best.length) : t;
}


function linkConvert(url, mode) {
if (typeof url !== 'string') return url;
var q = url.indexOf('?');
if (q < 0) return url;
var head = url.slice(0, q), rest = url.slice(q + 1), hash = '';
var h = rest.indexOf('#');
if (h >= 0) { hash = rest.slice(h); rest = rest.slice(0, h); }
if (head && (head.charAt(0) !== '/' || head.indexOf('//') >= 0)) return url; 
if (!rest) return url;
var parts = rest.split('&'), out = [], seen = {}, touched = false;
parts.forEach(function (p) {
var i = p.indexOf('='), k = i >= 0 ? p.slice(0, i) : p, v = i >= 0 ? p.slice(i + 1) : null;
var nk = mode === 'former' ? former('linkParam', k) : value('linkParam', k);
var vk = LINK_VALUES[mode === 'former' ? k : nk];
var nv = v;
if (vk && v !== null) {
var dv; try { dv = decodeURIComponent(v); } catch (e) { dv = v; }
var cv = mode === 'former' ? former(vk, dv) : value(vk, dv);
if (cv !== dv) nv = encodeURIComponent(cv);
}
if (nk !== k || nv !== v) touched = true;
if (!seen[nk]) { seen[nk] = true; out.push(v === null ? nk : nk + '=' + nv); }
if (mode === 'both') {
var fk = former('linkParam', nk), fv = v;
if (vk && v !== null) {
var dv2; try { dv2 = decodeURIComponent(v); } catch (e) { dv2 = v; }
var cv2 = former(vk, value(vk, dv2));
fv = cv2 !== dv2 ? encodeURIComponent(cv2) : v;
}
if (fk !== nk && !seen[fk]) { seen[fk] = true; out.push(v === null ? fk : fk + '=' + fv); touched = true; }
}
});
return touched ? head + '?' + out.join('&') + hash : url;
}

function dropParam(q, name) {
if (!q || typeof q.delete !== 'function') return q;
q.delete(name);
var f = former('linkParam', name);
if (f !== name) q.delete(f);
return q;
}
function link(url) { return linkConvert(url, 'new'); }
function linkBoth(url) { return linkConvert(url, 'both'); }
function formerLink(url) { return linkConvert(url, 'former'); }

var PUSH_KEYS = { titel: 'title', bis: 'until', bild: 'image', roh: 'raw', hinweis: 'notice' };
function pushToNew(msg) {
if (!isObj(msg)) return msg;
var out = copy(msg);
Object.keys(PUSH_KEYS).forEach(function (o) {
var n = PUSH_KEYS[o];
if (visible(out, o)) { if (!visible(out, n)) out[n] = out[o]; delete out[o]; }
});
if (typeof out.url === 'string') out.url = link(out.url);
if (typeof out.tag === 'string') out.tag = tag(out.tag);
return out;
}
var api = { VOCAB: VOCAB, AREA: AREA, value: value, former: former, changed: changed, both: both, ref: ref,
formerRef: formerRef, areaToNew: areaToNew, areaToFormer: areaToFormer, areaDataToNew: areaDataToNew,
areaDataToFormer: areaDataToFormer, formerGetters: formerGetters, FUND: FUND, fundDataToNew: fundDataToNew,
fundDataToFormer: fundDataToFormer, expenseToNew: expenseToNew, expenseToFormer: expenseToFormer, tag: tag,
formerTag: formerTag, link: link, linkBoth: linkBoth, dropParam: dropParam, formerLink: formerLink, pushToNew: pushToNew,
DESIGN: DESIGN, designToNew: designToNew, designToFormer: designToFormer, designGetters: designGetters };
if (typeof module === 'object' && module && module.exports) module.exports = api;
else if (root) {
root.PINN_VOCAB = api;


try {
var loc = root.location;
if (loc && loc.search && root.history && typeof root.history.replaceState === 'function') {
var fixed = linkBoth(loc.pathname + loc.search);
if (fixed !== loc.pathname + loc.search) root.history.replaceState(root.history.state, '', fixed + (loc.hash || ''));
}
} catch (e) {   }

(root.PINN_PARTS = root.PINN_PARTS || []).push('vocab');
}
})(typeof window !== 'undefined' ? window : this);

;
/* js/servermessages.js */


(function (root) {
'use strict';
var T = {
"srv.actionFailed": "操作“{action}”：{error}",
"srv.actionNotFound": "未找到操作或操作不完整。",
"srv.addonBackupIncomplete": "备份不完整：{file}",
"srv.addonBaseMissing": "目录中缺少基础插件：{id}",
"srv.addonBaseTooOld": "基础插件尚无所需版本：{id} {version}",
"srv.addonChecksum": "插件校验和不匹配。",
"srv.addonDataName": "数据名称“{name}”必须以“{id}_”开头。",
"srv.addonFileChecksum": "校验和不匹配：{file}",
"srv.addonFileCore": "该文件属于 pinn.，不会被覆盖：{file}",
"srv.addonFileMissing": "在 GitHub 上未找到文件：{url}",
"srv.addonFileOther": "该文件属于另一个插件：{file}",
"srv.addonFileTooBig": "文件过大：{file}",
"srv.addonIdCore": "此 ID 属于 pinn. 的一项功能。",
"srv.addonIdInvalid": "插件 ID 无效。",
"srv.addonManifestBad": "插件描述有误。",
"srv.addonManifestMismatch": "插件描述与目录不符。",
"srv.addonNeedsCore": "使用此插件前，需先将 pinn. 更新到 {version}。",
"srv.addonNoBackup": "此插件没有以前的版本。",
"srv.addonNoEnglish": "缺少扩展的英文文本。",
"srv.addonNoFiles": "该插件不包含任何文件。",
"srv.addonNoVersion": "清单中缺少版本。",
"srv.addonNotInCatalogue": "此插件不在目录中。",
"srv.addonNotInstalled": "该插件未安装。",
"srv.addonOtherAuthor": "已安装 {author} 制作的相同 ID 的扩展。",
"srv.addonPathNotAllowed": "不允许的路径：{file}",
"srv.addonRemoveDataFirst": "请先删除该插件的数据。",
"srv.addonSwitchOffFirst": "请先关闭该插件。",
"srv.addonTextKey": "文本键“{key}”必须以“{id}.”开头。",
"srv.addonTooBig": "该插件过大。",
"srv.addonTooManyFiles": "该插件文件过多。",
"srv.addonUnknown": "未知插件。",
"srv.addonZipNoManifest": "ZIP 中缺少 addon.json 文件。",
"srv.addonsAdminsOnly": "只有管理员可以查看插件。",
"srv.addonsMainAdmin": "插件适用于此服务器上的所有家庭——只有主管理员或其授权的管理员可以操作。",
"srv.addressNotAllowed": "不允许使用此地址——请使用公开链接。",
"srv.addressSearchStatus": "目前无法搜索地址（状态 {status}）。",
"srv.addressSearchUnavailable": "目前无法搜索地址——请稍后再试。",
"srv.addressUnknown": "该地址不存在——请检查链接。",
"srv.adminsChangeRoles": "只有管理员可以更改角色。",
"srv.adminsConnectGoogle": "只有你家庭的管理员可以连接 Google 账户。",
"srv.adminsCreateGuests": "只有管理员可以创建访客账户。",
"srv.adminsCreateProfiles": "只有管理员可以创建个人资料。",
"srv.adminsDeleteProfiles": "只有管理员可以删除个人资料。",
"srv.adminsDisconnectGoogle": "只有你家庭的管理员可以断开 Google 账户。",
"srv.adminsLinkProfiles": "只有管理员可以关联个人资料。",
"srv.adminsOnly": "仅限管理员。",
"srv.adminsRemoveAppleId": "只有你家庭的管理员可以移除 Apple ID。",
"srv.adminsRemovePin": "只有管理员可以移除其他个人资料的 PIN。",
"srv.adminsResetPasswords": "只有管理员可以重置密码。",
"srv.adminsSetAppleId": "只有你家庭的管理员可以保存 Apple ID。",
"srv.aiBadKey": "Gemini 密钥（PINN_GEMINI_KEY）无效。",
"srv.aiBusy": "Google Gemini 当前负载过高，请稍后再试。",
"srv.aiDenied": "Google 拒绝访问（403）：{error}——密钥所在项目中是否已启用“Generative Language API”？",
"srv.aiFileTooBig": "文件太大，AI 无法处理。",
"srv.aiFilesTooBig": "文件合计太大，AI 无法处理（最多约 13 MB）。",
"srv.aiKeyMissing": "服务器上未设置 AI（.env 中缺少 PINN_GEMINI_KEY）。",
"srv.aiNoLetter": "其中没有识别出家长信。",
"srv.aiNoMeter": "照片中没有识别出表计读数。",
"srv.aiNoPack": "照片中没有识别出药盒。",
"srv.aiNoPhoto": "未收到照片。",
"srv.aiNoRecipe": "AI 没有识别出食谱。",
"srv.aiNoRecipeGiven": "未提交食谱。",
"srv.aiNoRecipePage": "页面上没有找到食谱。",
"srv.aiNoTimetable": "照片中没有识别出课程表。",
"srv.aiNotSetUp": "服务器上未设置 AI。",
"srv.aiPhotoTooBig": "照片太大，AI 无法处理。",
"srv.aiQuota": "Gemini 免费额度暂时用完了，请一分钟后（或明天）再试。",
"srv.aiUnreadable": "无法读取 Gemini 的回复。",
"srv.answerUnconvertible": "无法转换响应：{error}",
"srv.appleCalFamilyOnly": "Apple 日历仅适用于家庭中的个人资料（主管理员不属于任何家庭）。",
"srv.appleLogin401": "登录失败（401）——电子邮件或 App 专用密码错误。",
"srv.appleNoAccount": "你的个人资料尚未连接 iCloud 账户。",
"srv.appleNoFamilyId": "你的家庭尚未保存 Apple ID（设置 → 日历 → 编辑）。",
"srv.applePasswordBroken": "无法解密已保存的密码（密钥已更改？）。请重新输入 Apple ID 和 App 专用密码。",
"srv.areaMissing": "缺少区域 {name}。",
"srv.areasNotReady": "服务器上尚未设置家庭区域。",
"srv.areasNotSetUp": "服务器上尚未设置区域。",
"srv.autoLinkUnknown": "未知或已关闭的自动化链接。",
"srv.autoUpdateMainAdmin": "自动更新会影响此服务器上的所有家庭——只有主管理员或其授权的管理员可以操作。",
"srv.backgroundSaveFailed": "无法保存背景：{error}",
"srv.backupCreateAdminsOnly": "只有管理员可以创建备份。",
"srv.backupFaulty": "备份有误。",
"srv.backupGone": "此备份不存在（或已不存在）。",
"srv.backupUnknown": "未知的备份。",
"srv.backupsAdminsOnly": "只有管理员能看到备份和更新。",
"srv.badRedirect": "无效的重定向。",
"srv.bannerSaveFailed": "无法保存横幅：{error}",
"srv.betaNotNewer": "这个预发布版并不比已安装的版本更新。",
"srv.betaReleased": "这个预发布版已作为正式版发布——请使用普通更新。",
"srv.birthdaysReadFailed": "无法读取生日：{error}",
"srv.calAlreadyLinked": "此日历已以“{name}”关联。",
"srv.calChoosePeople": "请至少选择一个人。",
"srv.calCollectionsFailed": "无法在服务器上创建日历集合。",
"srv.calNotFound": "未找到日历。",
"srv.calNotInAccount": "在你的 {provider} 账户中未找到此日历。",
"srv.calNotLoaded": "尚未加载——{name}：{error}",
"srv.calOwnFamilyOnly": "只有家庭中的个人资料才能使用自己的日历。",
"srv.calOwnerChange": "只有其所有者（共享日历则为管理员）可以更改此日历。",
"srv.calOwnerDelete": "只有其所有者（共享日历则为管理员）可以删除此日历。",
"srv.calReadOnly": "日历“{name}”为只读。",
"srv.calReadOnlyIn": "日历“{name}”在 {provider} 中为只读。",
"srv.calViewOnly": "日历“{name}”已设为“仅查看”。无法手动添加、修改或删除其中的日程。",
"srv.caldavAuth": "登录 CalDAV 服务器失败——用户名或密码错误。",
"srv.caldavBadAddress": "CalDAV 服务器给出的地址不在允许的服务器列表中。",
"srv.caldavBadUrl": "请输入有效的服务器地址（例如 https://dav.example.org/dav.php）。",
"srv.caldavHttpHome": "不使用 HTTPS 时，只支持在允许的 CalDAV 服务器列表中以 http:// 开头填写的家庭网络地址。",
"srv.caldavMissing": "请输入服务器地址、用户名和密码。",
"srv.caldavNoAccount": "你的个人资料还没有连接 CalDAV 账户。",
"srv.caldavNotAllowed": "此服务器地址不在允许的 CalDAV 服务器列表中。",
"srv.caldavNotFound": "在此地址未找到 CalDAV 服务器。请输入完整地址（例如 https://dav.example.org/dav.php）。",
"srv.caldavOff": "此服务器未启用 CalDAV。",
"srv.caldavServer": "CalDAV 服务器返回了错误。",
"srv.caldavUnreachable": "无法连接 CalDAV 服务器。",
"srv.calendarNotFound": "未找到日历“{name}”。",
"srv.calsAdded": {"other":"已添加 {n} 个日历。"},
"srv.calsRemoved": {"other":"已移除 {n} 个日历。"},
"srv.calsSwitched": {"other":"已切换 {n} 个日历。"},
"srv.cantManageDevices": "你不能管理此个人资料的设备。",
"srv.chooseAddressSuggestion": "请从建议中选择一个地址。",
"srv.chooseCalendarFrom": "请从你的 {provider} 账户中选择一个日历。",
"srv.chooseFamily": "请选择一个家庭。",
"srv.chooseValidPeriod": "请选择有效的时间段。",
"srv.collectionGone": "此集合不存在。",
"srv.collectionMissing": "服务器上缺少集合“{name}”。",
"srv.collectionNotInExport": "此集合不属于导出内容。",
"srv.confirmDelete": "请确认删除。",
"srv.connectAccountFirst": "请先连接你的 {provider} 账户。",
"srv.contactsLoadFailed": "无法加载联系人（状态 {status}）。",
"srv.createInFailed": "在 {provider} 中创建失败（状态 {status}）。",
"srv.currentPasswordWrong": "当前密码不正确。",
"srv.dashboardFamilyGone": "此看板所属的家庭已不存在。",
"srv.dashboardSetupFailed": "无法设置看板：{error}",
"srv.dataFolderUnreachable": "无法访问数据文件夹。",
"srv.dataMissing": "缺少数据。",
"srv.dataTooBig": "数据过大。",
"srv.davAnswerIncomplete": "日历服务器的响应不完整（{what}）。",
"srv.davLoadFailed": "无法读取日历服务器（{what}，状态 {status}）。",
"srv.deleteInFailed": "在 {provider} 中删除失败（状态 {status}）。",
"srv.designNotSaved": "外观未保存（个人资料中缺少字段“{field}”）。",
"srv.designSaveFailed": "无法保存外观：{error}",
"srv.destinationNoCoords": "缺少目的地的坐标。",
"srv.deviceNotAccepted": "{device}：{action}——设备第二次也没有接受任务。",
"srv.deviceNotFound": "未找到设备。",
"srv.deviceOtherFamily": "此设备属于另一个家庭。",
"srv.deviceSignedOut": "此设备已退出 pinn.。请重新登录。",
"srv.enterAppPassword": "请输入 App 专用密码（格式 xxxx-xxxx-xxxx-xxxx）。",
"srv.enterAppleId": "请输入有效的 Apple ID（电子邮件地址）。",
"srv.enterCalendarName": "请输入日历名称。",
"srv.enterDate": "请填写日期。",
"srv.enterDueDate": "请输入截止日期。",
"srv.enterFamilyAdminName": "请输入家庭管理员的名称。",
"srv.enterFamilyName": "请输入家庭名称。",
"srv.enterGuestName": "请输入访客账户的名称。",
"srv.enterTimeLike": "请输入类似 04:30 的时间。",
"srv.enterTitle": "请输入标题。",
"srv.enterUsername": "请输入用户名。",
"srv.entryGone": "此条目已不存在。",
"srv.eventFieldsRequired": "href、uid、标题、开始日期和结束日期为必填项。",
"srv.eventLoadFailed": "无法加载日程（状态 {status}）。",
"srv.eventNotFound": "未找到日程。",
"srv.eventTooLong": "日程太长（请缩短备注）。",
"srv.eventsLoadFailed": "无法加载日程（状态 {status}）。",
"srv.eventsLoaded": {"other":"已加载 {n} 个日程。"},
"srv.eventsTakenOver": {"other":"已从 {provider} 导入 {n} 个日程。"},
"srv.expenseNotFound": "未找到该支出。",
"srv.exportAdminsOnly": "只有管理员可以创建导出。",
"srv.exportOwnFamilyOnly": "你只能导出自己的家庭。",
"srv.familyAdminBackground": "只有家庭管理员可以更改背景。",
"srv.familyAdminEndDashboard": "只有家庭管理员可以结束看板。",
"srv.familyAdminSetupDashboard": "只有家庭管理员可以设置看板。",
"srv.familyAdminsOnly": "这只对家庭的管理员有效。",
"srv.familyAdminsSeeDashboards": "只有家庭管理员可以查看看板设备。",
"srv.familyCreateFailed": "无法创建家庭（{step}）：{error}",
"srv.familyDeleteFailed": "无法删除家庭：{error}",
"srv.familyExists": "已存在同名家庭。",
"srv.familyGone": "此家庭不存在（或已不存在）。",
"srv.familyGroupAll": "家庭小组自动属于所有人。",
"srv.familyGroupFixed": "家庭小组自动属于所有人——无法设置。",
"srv.familyGroupNoDelete": "无法删除家庭小组。",
"srv.familyNotFound": "未找到家庭。",
"srv.familyProfilesOnly": "仅限家庭成员的个人资料。",
"srv.familyUnknown": "该家庭不存在。请检查名称。",
"srv.fetchTimeout": "获取超时。",
"srv.fieldMissing": "缺少 {field}。",
"srv.fileGone": "此文件已不存在。",
"srv.fileMissingNas": "NAS 上缺少此文件。",
"srv.fileNoAccess": "无权访问此文件。",
"srv.fileNotThisFamily": "此文件不属于此家庭。",
"srv.fileTooBig": "文件过大。",
"srv.forecastUnavailable": "无法获取天气预报：请家庭管理员在 设置 → 家 → 天气 里填写和风天气 API Key 与专属 API Host（控制台-设置查看，形如 https://abc.xyz.qweatherapi.com）。",
"srv.fundGone": "此资金池已不存在。",
"srv.fundNoAccess": "无权访问此资金池。",
"srv.fundNoPermission": "你没有此资金池的权限。",
"srv.fundOwnerDelete": "只有创建该资金池的人可以删除它。",
"srv.fundOwnerSetup": "只有创建该资金池的人可以设置它。",
"srv.fundsMax": "已有 30 个资金池。",
"srv.geminiError": "Gemini 错误：{error}",
"srv.geminiNoAnswer": "Gemini 没有给出回答。",
"srv.geminiNoAnswerReason": "Gemini 没有给出回答（{reason}）。",
"srv.geminiRefused": "Gemini 拒绝了请求（{reason}）。",
"srv.geminiUnreachable": "无法访问 Google Gemini：{error}",
"srv.githubDown": "目前无法访问 GitHub。",
"srv.githubStatus": "GitHub 没有响应（{status}）。",
"srv.googleAllowCalendar": "请在登录 Google 时允许访问日历（勾选）并重新连接。",
"srv.googleApiOff": "Google Cloud 项目中尚未启用“{api}”（console.cloud.google.com → API 和服务 → 库 → “{api}” → 启用）。",
"srv.googleApiOffRefresh": "{text} 然后在 pinn. 中点按“立即更新”。",
"srv.googleCalListFailed": "无法加载 Google 日历列表：{error}",
"srv.googleCalUnreadable": "无法读取此 Google 日历（状态 {status}）。",
"srv.googleCancelled": "Google 登录已取消。",
"srv.googleClientAdminOnly": "只有管理员可以为 pinn. 保存 Google 访问凭据。",
"srv.googleClientIdFormat": "客户端 ID 以“.apps.googleusercontent.com”结尾——请从 Google Cloud Console 完整复制。",
"srv.googleClientInEnv": "Google 访问凭据已在 .env 中——将从那里使用。",
"srv.googleClientSecret": "请完整粘贴客户端密钥。",
"srv.googleContactsScope": "Google 账号尚未允许 pinn. 读取联系人。请重新连接 Google，并在那里勾选联系人。",
"srv.googleHttpsOnly": "Google 只允许通过 https 地址登录。请通过 https://… 打开 pinn.（例如 https://your-subdomain.duckdns.org:8443），或在 .env 中填写 PINN_ADRESSE。",
"srv.googleLoginFailed": "登录 Google 失败：{error}",
"srv.googleNoAccount": "你的个人资料尚未连接 Google 账户。",
"srv.googleNoCode": "Google 没有发送授权。",
"srv.googleNoFamilyAccount": "你的家庭尚未连接 Google 账户（设置 → 日历 → 编辑）。",
"srv.googleNoRefresh": "Google 未授予永久访问权限。请在 myaccount.google.com → 安全性 → 第三方应用 中移除 pinn. 的访问权限，然后重新连接。",
"srv.googleNotSetUp": "此服务器尚未设置 Google：请在 .env 中填写 PINN_GOOGLE_CLIENT_ID 和 PINN_GOOGLE_CLIENT_SECRET，并用“docker compose up -d”重新创建容器（仅重启不够）——或在 pinn. 的 设置 → 日历 → 添加日历 → Google 中填写这两个值。",
"srv.googleProblem": "Google：{error}",
"srv.googleReports": "Google 报告：{error}",
"srv.googleRevoked": "与 Google 的连接已过期或被撤销。请在 设置 → 日历 → 编辑 中重新连接 Google。如果每周都这样，说明 Google Cloud 中的应用仍处于“Testing”状态：Google 会在 7 天后断开每个连接。服务账号没有此限制：设置 → 日历 → 添加日历 → Google。",
"srv.googleRevokedOwn": "与你的 Google 账户的连接已过期或被撤销。请在 设置 → 日历 → 我的日历 中重新连接 Google。如果每周都这样，说明 Google Cloud 中的应用仍处于“Testing”状态：Google 会在 7 天后断开每个连接。服务账号没有此限制：设置 → 日历 → 添加日历 → Google。",
"srv.googleSecretBroken": "无法解密已保存的 Google 访问凭据（密钥已更改？）。请重新连接 Google。",
"srv.googleSignInExpired": "登录已过期或无效。请在 pinn. 中再次点按“连接 Google”。",
"srv.gserviceAddress": "请输入日历地址，例如 name@gmail.com 或 …@group.calendar.google.com。",
"srv.gserviceBroken": "已保存的服务账号密钥无法再读取。请重新选择密钥文件。",
"srv.gserviceFile": "这不是服务账号的密钥文件。请选择 Google 下载的 JSON 文件。",
"srv.gserviceFreeBusy": "日历“{calendar}”只共享了忙碌状态。请在 Google 日历中允许“更改活动”。",
"srv.gserviceNotShared": "Google 找不到日历“{calendar}”。请检查地址，并把日历共享给 {email}。Google 可能需要几分钟才能生效。",
"srv.gserviceRefused": "Google 不接受该服务账号的密钥：{error}。如果密钥已在 Google Cloud 中删除，请创建新的密钥并选择新文件。",
"srv.guestCreateFailed": "无法创建访客账户（该名称在此家庭中已被使用？）。",
"srv.guestNoFinance": "访客账户无权访问财务。",
"srv.guestNoMember": "访客账户不能与家庭成员关联。",
"srv.guestNoPassword": "访客账户没有密码。",
"srv.guestNoPasswordDash": "访客账户没有密码——只能通过家庭看板打开。",
"srv.guestNoPin": "访客账户没有 PIN。",
"srv.guestRoleFailed": "无法设置访客账户的角色。请重启 PocketBase 后重试。",
"srv.guestRoleFixed": "访客账户的角色无法更改。",
"srv.guestsMax": "每个资金池最多 {n} 位访客。",
"srv.guestsNoAccounts": "访客无法连接账户。",
"srv.guestsNoBanner": "访客无法更改横幅。",
"srv.guestsNoCalendars": "访客无法创建日历。",
"srv.guestsNoDocuments": "访客账户无法访问文档。",
"srv.haBadJson": "附加数据不是有效的 JSON。",
"srv.haBadRequest": "Home Assistant：{error}。",
"srv.haBadService": "无效的服务：{service}",
"srv.haDenied": "Home Assistant 拒绝访问——请检查令牌。",
"srv.haEnterAddress": "请输入 Home Assistant 的地址，例如 192.168.178.10",
"srv.haEnterToken": "请输入长期访问令牌。",
"srv.haInvalidRequest": "无效请求",
"srv.haLocalName": "“{host}”在 pinn. 服务器中无法使用（Docker 不解析 .local 名称）。请输入 Home Assistant 的 IP 地址，例如 192.168.178.10——可在 Home Assistant 的 设置 → 系统 → 网络 或你的路由器中找到。",
"srv.haNoAnswer": "此地址没有 Home Assistant 响应——已尝试：{list}。Home Assistant 是否在运行，IP 是否正确？pinn. 服务器必须能从 Docker 容器访问它。",
"srv.haNotConnected": "Home Assistant 尚未连接（设置 → 智能家居 → Home Assistant）。",
"srv.haNotFound": "未找到（{path}）——请检查实体或服务。",
"srv.haOffFailed": "{name}（关闭）：{error}",
"srv.haStatus": "Home Assistant 返回状态 {status}。",
"srv.haTokenChars": "令牌包含无效字符——请只粘贴令牌本身（Home Assistant 中的长字符串）。",
"srv.haTokenRejected": "已在 {url} 找到 Home Assistant，但令牌被拒绝。请在 Home Assistant 的 个人资料 → 安全 → “长期访问令牌” 中创建新令牌并完整粘贴（它只显示一次）。",
"srv.haTokenTooLong": "令牌太长。",
"srv.haUnreachable": "无法访问 Home Assistant（{url}）。它是否在运行，NAS 能否访问该地址？",
"srv.homeNetworkOnly": "只能从家庭网络访问。",
"srv.householdFundAdminsDelete": "只有管理员可以删除家庭资金池。",
"srv.householdFundAdminsSetup": "只有管理员可以设置家庭资金池。",
"srv.householdNeedsAdmin": "家庭资金池中必须至少有一名管理员。",
"srv.householdNoLeave": "无法退出家庭资金池——由管理员设置。",
"srv.icloudContacts401": "登录 iCloud 联系人失败（401）——请检查 Apple ID 或 App 专用密码。",
"srv.icloudContactsNoAccount": "iCloud 联系人：未找到账户（current-user-principal）。",
"srv.icloudContactsNoFolder": "iCloud 联系人：未找到通讯录文件夹。",
"srv.icloudLoginFailed": "登录 iCloud 失败：{error}",
"srv.icloudProblem": "iCloud：{error}",
"srv.imageInvalid": "图片无效或过大。",
"srv.imageTooBigOrNoImage": "图片过大或不是图片。",
"srv.invalidBanner": "横幅无效。",
"srv.invalidBarcode": "无效的条形码。",
"srv.invalidCalendarAddress": "无效的日历地址。",
"srv.invalidChoice": "{name} 的选项无效。",
"srv.invalidDate": "无效的日期。",
"srv.invalidEntity": "无效的实体。",
"srv.invalidFamily": "无效的家庭。",
"srv.invalidFileName": "无效的文件名。",
"srv.invalidFund": "无效的资金池。",
"srv.invalidId": "无效的 ID。",
"srv.invalidIsin": "无效的 ISIN。",
"srv.invalidMember": "无效的成员。",
"srv.invalidMonth": "无效的月份。",
"srv.invalidProfile": "无效的个人资料。",
"srv.invalidRecord": "无效的记录。",
"srv.invalidValue": "{name} 的值无效。",
"srv.invalidWeek": "无效的周。",
"srv.invalidYear": "无效的年份。",
"srv.inviteGone": "此邀请已失效。请索取新的二维码。",
"srv.kidsPageBlocked": "在儿童页面上无法进行。",
"srv.konfigMissing": "未挂载“konfig”文件夹——请使用新的 docker-compose.yaml 并运行“docker compose up -d”。",
"srv.konfigReadOnly": "“konfig”文件夹为只读。",
"srv.lastAdmin": "家庭中必须至少保留一名管理员。",
"srv.linkedCalGone": "在 {provider} 中已找不到关联的日历“{name}”。",
"srv.linkedNotLoaded": "已关联——但尚无法加载日程：{error}",
"srv.logAdminsOnly": "只有管理员可以查看错误日志。",
"srv.loginFailed": "登录失败。请检查个人资料和密码。",
"srv.loginLocked": "登录失败。失败尝试次数过多——请在 {wait}后重试。",
"srv.loginLockedNet": "登录失败。此设备或网络的失败尝试次数过多——请在 {wait}后重试。",
"srv.loginUnexpectedStatus": "登录时出现意外状态：{status}",
"srv.mainAdminCreateFamily": "只有主管理员可以创建家庭。",
"srv.mainAdminDeleteFamily": "只有主管理员可以删除家庭。",
"srv.mainAdminFamilies": "只有主管理员可以管理家庭。",
"srv.mainAdminRenameFamily": "只有主管理员可以重命名家庭。",
"srv.mainAdminRestart": "只有主管理员可以重启 pinn.。",
"srv.mainAdminSetup": "只有主管理员可以设置 pinn.。",
"srv.maintBusy": "已有备份或更新正在进行。",
"srv.maintImage": "pinn. 以现成镜像运行——请在 Portainer 中更新（“Update the stack”并勾选“Re-pull image”）。",
"srv.maintNoDocker": "“wartung”容器无法访问 Docker。",
"srv.maintNotMounted": "“wartung”文件夹未挂载——请运行一次 sudo sh pinn-setup.sh。",
"srv.maintNotRunning": "“wartung”容器未运行——请运行一次 sudo sh pinn-setup.sh。",
"srv.maintReadOnly": "“wartung”文件夹是只读的。",
"srv.memberLinked": "该家庭成员已与个人资料“{name}”关联。",
"srv.moveCreateFailed": "移动失败（在新日历中创建时，状态 {status}）。",
"srv.moveFailed": "移动失败：{error}",
"srv.movePartial": "移动仅部分成功：已在新日历中创建，但无法删除原日历中的旧版本（状态 {status}）。请在 {provider} 日历中手动删除旧日程。",
"srv.movePartialOwn": "移动仅部分成功：已在新日历中创建，但无法删除旧版本（{error}）。",
"srv.newPasswordSame": "新密码必须与旧密码不同。",
"srv.newPasswordShort": "新密码至少需要 8 个字符。",
"srv.noBanner": "没有横幅。",
"srv.noBeta": "目前没有预发布版。",
"srv.noCalendarConnected": "你的家庭尚未连接日历——请在 设置 → 日历 → 编辑 中保存 Apple ID 或连接 Google 账户。",
"srv.noCalendars": "没有找到日历。",
"srv.noCalendarsSelected": "未选择日历。",
"srv.noChanges": "没有更改。",
"srv.noConnection": "无法连接（{error}）。",
"srv.noData": "没有数据。",
"srv.noFamily": "没有家庭。",
"srv.noFamilyOnServer": "此服务器上还没有家庭。",
"srv.noFinanceAccess": "无权访问财务。",
"srv.noGeminiModel": "没有可用的 Gemini 模型（{error}）。",
"srv.noNewerVersion": "没有更新的版本。",
"srv.noOwnCalendar": "不涉及自己的日历。",
"srv.noQuoteFound": "未找到价格。",
"srv.notADashboard": "此设备未（或不再）设置为家庭看板。",
"srv.notAllowed": "不允许。",
"srv.notForGuests": "访客账号不可用。",
"srv.notOnKidsPage": "在儿童页面上无法进行。",
"srv.notSignedIn": "未登录。",
"srv.outlookUnknown": "未知的预览。",
"srv.ownFundNoLeave": "你无法退出自己的资金池。",
"srv.ownProfileNoDelete": "无法删除自己的个人资料。",
"srv.ownerOnlyDelete": "作为所有者，你只能删除该资金池。",
"srv.passwordShort": "密码至少需要 8 个字符。",
"srv.periodTooLong": "时间段太长（最多 60 天）。",
"srv.photoInvalid": "无法使用这张照片。",
"srv.pickImageFirst": "请先选择一张图片。",
"srv.pickPerson": "请至少选择一个人。",
"srv.pinFamilyOnly": "只有家庭中的个人资料才有 PIN。",
"srv.pinFormat": "PIN 必须是 4 位或 6 位数字。",
"srv.pinRequiredDashboard": "只要设置了家庭看板，每个个人资料都需要 PIN。",
"srv.pinnAddressUnknown": "无法确定 pinn. 的地址。",
"srv.profileCreateFailed": "无法创建个人资料（该名称在此家庭中已被使用？）。",
"srv.profileGone": "此个人资料已不存在。",
"srv.profileNoFamily": "你的个人资料不属于任何家庭。",
"srv.profileNoOwnGoogle": "此个人资料无法连接自己的 Google 账户。",
"srv.profileNoPin": "此个人资料还没有 PIN。请先用密码登录一次。",
"srv.profileNotFound": "未找到个人资料。",
"srv.profileOtherFamily": "此个人资料属于另一个家庭。",
"srv.pushBadEndpoint": "无效的设备地址。",
"srv.pushNoDevice": "你的个人资料没有注册设备。请在此设备上停用后重新启用。",
"srv.pushNoneReached": "未送达任何设备：{error}",
"srv.pushRegisterFailed": "无法注册设备：{error}",
"srv.pushSettingsNotSaved": "设置未保存（个人资料中缺少字段“push_einstellungen”）。",
"srv.qweatherHostInvalid": "和风天气 API Host 无效，请填写以 qweather.com 或 qweatherapi.com 结尾的 https:// 域名。",
"srv.qweatherHostRequired": "请填写你的专属 API Host。原公共地址 api.qweather.com 已停用，新地址在控制台-设置查看，形如 https://abc.xyz.qweatherapi.com。",
"srv.qweatherKeyInvalid": "和风天气 API Key 无效或已过期，请到 console.qweather.com 检查项目凭据。",
"srv.recipeAddressNotAllowed": "不允许此地址——请使用公开的食谱链接。",
"srv.recipePageBlocked": "食谱页面目前阻止了请求（状态 {status}）——请几分钟后再试。",
"srv.recipePageEmpty": "食谱页面为空。",
"srv.recipePageGone": "食谱页面不存在（或已不存在）——请检查链接。",
"srv.recipePageStatus": "食谱页面没有响应（状态 {status}）。",
"srv.recipePageUnreachable": "无法访问食谱页面（{error}）。",
"srv.residenceAdminOnly": "只有家庭管理员可以更改住址。",
"srv.restoreMainAdmin": "恢复会影响此服务器上的所有家庭——只有主管理员或他授权的管理员可以执行。",
"srv.rightMainAdmin": "只有主管理员可以授予此权限。",
"srv.saveFailed": "保存失败：{error}",
"srv.secretBroken": "无法解密已保存的凭据（密钥已更改？）。请在你自己的日历中重新连接该账户。",
"srv.settingNotSaved": "无法保存该设置。",
"srv.setupIncomplete": "设置不完整：缺少 {list}。",
"srv.sosFailed": "无法触发警报——请直接拨打电话（{nr}）。",
"srv.sosGone": "此求救已不存在。",
"srv.sosNotLinked": "你的个人资料未关联任何家庭成员——请直接拨打电话（{nr}）。",
"srv.startEndRequired": "开始日期和结束日期为必填项。",
"srv.startPasswordRemote": "无法通过互联网使用初始密码登录。请先在家庭网络中登录（http://<NAS-IP>:8090）并设置自己的密码。",
"srv.startPasswordShort": "初始密码至少需要 8 个字符。",
"srv.stepFamilyAdmin": "创建家庭管理员",
"srv.stepFamilyData": "创建家庭数据",
"srv.stepSaveFamily": "保存家庭",
"srv.syncDone": "来自 {cals} 个日历的 {count} 个日程",
"srv.syncDoneSkipped": "来自 {cals} 个日历的 {count} 个日程——无法读取：{list}",
"srv.taskNotFound": "未找到任务。",
"srv.timeZoneNotSaved": "无法保存时区。",
"srv.titleCalStartEndRequired": "标题、日历、开始日期和结束日期为必填项。",
"srv.titleStartEndRequired": "标题、开始日期和结束日期为必填项。",
"srv.tooManyBanners": "自定义横幅太多。",
"srv.tooManyFails": "失败尝试次数过多。请在 {wait}后重试。",
"srv.tooManyFailsNet": "此设备或网络的失败尝试次数过多。请在 {wait}后重试。",
"srv.tooManyRedirects": "重定向次数过多。",
"srv.trashGone": "该条目已不在回收站中。",
"srv.trashNoAccess": "此档案没有回收站。",
"srv.trashParentGone": "“{name}”已不存在。请先恢复该条目所属的内容。",
"srv.typicalUnavailable": "典型值暂时不可用。",
"srv.unknownAccountKind": "未知的账户类型。",
"srv.unknownArea": "未知区域。",
"srv.unknownError": "未知错误",
"srv.unknownPerson": "未知人员。",
"srv.unknownRhythm": "未知的频率。",
"srv.unknownStep": "未知步骤。",
"srv.unknownTimeZone": "未知时区。",
"srv.unlockAdminsOnly": "只有管理员可以解锁。",
"srv.updateInFailed": "在 {provider} 中更新失败（状态 {status}）。",
"srv.updateMainAdmin": "更新会影响此服务器上的所有家庭——只有主管理员或他授权的管理员可以执行。",
"srv.vacBackToDock": "{device}：{action}——机器人立即返回了基站（路被挡住、门关着？）。任务已取消；今天 pinn. 不再为此设备自动启动任何任务。",
"srv.vacChoose": "请选择扫地机器人（vacuum.…）。",
"srv.vacChooseForDevice": "请为设备选择扫地机器人（vacuum.…）。",
"srv.vacErrorAbort": "{device}：{action}——机器人报告错误（例如房间无法到达、门关着？）。任务已取消；今天 pinn. 不再为此设备自动启动任何任务。",
"srv.vacMapNoRooms": "地图中没有房间——请在 Roborock 应用中划分地图并命名房间。",
"srv.vacNoRoom": "没有房间：此操作使用家务任务的房间——请通过清洁启动，或选择固定房间。",
"srv.vacNoRooms": "未选择房间。",
"srv.vacNoSuctionOff": "此机器人无法关闭吸力——这里无法仅拖地。",
"srv.vacNoWaterOff": "此机器人无法关闭水量——这里无法仅吸尘。",
"srv.vacNotFound": "未找到扫地机器人：{entity}",
"srv.vacRoomMissing": "扫地机器人的地图上没有房间“{room}”。请在 Roborock 应用中使用相同的名称，或为此操作选择固定房间。",
"srv.vacRoomMissingList": "扫地机器人的地图上没有房间“{room}”（现有：{list}）。请在 Roborock 应用中使用相同的名称，或为此操作选择固定房间。",
"srv.vacTurnedBack": "{device}：{action}——机器人很快就返回了（路被挡住、门关着？）。任务已取消；今天 pinn. 不再为此设备自动启动任何任务。",
"srv.validAmount": "请输入有效金额。",
"srv.waitMinutes": {"other":"{n} 分钟"},
"srv.waitSeconds": {"other":"{n} 秒"},
"srv.weatherHourlyEmpty": "逐小时预报暂时没有数据。",
"srv.wrongPassword": "密码错误。",
"srv.wrongPasswordLocked": "密码错误。失败尝试次数过多——请在 {wait}后重试。",
"srv.wrongPin": "PIN 错误。",
"srv.wrongPinLocked": "PIN 错误。失败尝试次数过多——请在 {wait}后重试。",
"srv.youNoFinance": "你无权访问财务。",
};

function msg(key, vals) {
var t = T[key];
if (t === undefined) return key;
if (typeof t === 'object') t = (vals && Number(vals.n) === 1 && t.one) ? t.one : t.other;
return String(t).replace(/\{(\w+)\}/g, function (m, k) { return vals && vals[k] !== undefined && vals[k] !== null ? String(vals[k]) : m; });
}

var exact = null, patterns = null;
function index() {
exact = {}; patterns = [];
Object.keys(T).forEach(function (key) {
var forms = typeof T[key] === 'object' ? Object.keys(T[key]).map(function (f) { return T[key][f]; }) : [T[key]];
forms.forEach(function (t) {
if (t.indexOf('{') < 0) { if (!exact[t]) exact[t] = key; return; }
var names = [];
var src = t.split(/(\{\w+\})/).map(function (part) {
var m = /^\{(\w+)\}$/.exec(part);
if (m) { names.push(m[1]); return '([\\s\\S]*?)'; }
return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}).join('');
patterns.push({ key: key, names: names, re: new RegExp('^' + src + '$'), fixed: t.replace(/\{\w+\}/g, '').length });
});
});

patterns.sort(function (a, b) { return b.fixed - a.fixed; });
}
function match(text) {
if (typeof text !== 'string') return null;
if (!exact) index();
var s = text.trim();
if (exact[s]) return { key: exact[s], vals: {} };
for (var i = 0; i < patterns.length; i++) {
var m = patterns[i].re.exec(s);
if (!m) continue;
var vals = {};
patterns[i].names.forEach(function (n, j) { vals[n] = m[j + 1]; });
return { key: patterns[i].key, vals: vals };
}
return null;
}
var api = { T: T, msg: msg, match: match, has: function (key) { return T[key] !== undefined; } };
if (typeof module === 'object' && module && module.exports) module.exports = api;
else if (root) {
root.PINN_SERVER_MESSAGES = api;

(root.PINN_PARTS = root.PINN_PARTS || []).push('servermessages');
}
})(typeof window !== 'undefined' ? window : this);

;
/* js/serveraccess.js */




let authExpiredHandled = false;
function serverMessageText(s, depth) {
if (typeof s !== 'string' || !window.PINN_I18N) return s;

if (s.indexOf('\n') !== -1) return s.split('\n').map(part => serverMessageText(part, depth)).join(' ');
const m = window.PINN_SERVER_MESSAGES ? PINN_SERVER_MESSAGES.match(s) : null;
if (!m || !PINN_I18N.has(m.key)) return s;

const vals = {};
for (const k of Object.keys(m.vals)) vals[k] = (depth || 0) < 2 ? serverMessageText(m.vals[k], (depth || 0) + 1) : m.vals[k];
return tk(m.key, vals);
}

function localizeServerAnswer(data) {
if (data && typeof data === 'object' && !Array.isArray(data)) {
for (const f of ['error', 'hint', 'hinweis', 'message', 'fehler', 'roomsError', 'raeumeFehler', 'forecastError']) if (typeof data[f] === 'string') data[f] = serverMessageText(data[f]);
}
return data;
}
async function apiFetch(url, opts = {}) {
const headers = { ...(opts.headers || {}) };


headers['X-Pinn-Api'] = '2';
const signedIn = !!pb.authStore.token;
if (signedIn) headers['Authorization'] = pb.authStore.token;
const res = await fetch(url, { ...opts, headers });
try {
const json = res.json.bind(res);


res.json = async () => {
const data = localizeServerAnswer(await json());
try { if (window.PINN_API_KEYS) PINN_API_KEYS.formerGetters(data); } catch (e) {   }
return data;
};
} catch (e) {   }


if (res.status === 401 && !signedIn) return res;
if (res.status === 401 && pinnSignedOutHeader(res)) { handleRemoteLogout(); return res; }
if (res.status === 401 && !authExpiredHandled) {
authExpiredHandled = true;
if (isDashboardDevice()) { returnToDashboard(); return res; } 
pb.authStore.clear();
alert(tk('app.sessionHasExpiredPlease'));
location.reload();
}
return res;
}

function applySessionOnlyRule() {
try {
if (localStorage.getItem(LS_SESSION_ONLY) === '1' && !sessionStorage.getItem(SS_SESSION_ALIVE)) {
pb.authStore.clear();
localStorage.removeItem(LS_SESSION_ONLY);
}
} catch (e) {   }
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('serveraccess');

;
/* js/keyboard.js */




const AUTH_SCREEN_IDS = ['loginScreen', 'forcePasswordScreen', 'mainAdminScreen', 'setupScreen'];
function fitAuthScreensToViewport() {
const vv = window.visualViewport;
const kbOpen = !!(vv && window.innerHeight - vv.height > 120);
AUTH_SCREEN_IDS.forEach(id => {
const el = document.getElementById(id);
if (!el) return;
if (vv && kbOpen) {
el.style.height = vv.height + 'px';
el.style.top = vv.offsetTop + 'px';
} else {
el.style.height = '';
el.style.top = '';
}
el.classList.toggle('kb-open', kbOpen);
});
}
function scrollFocusedAuthField(target) {
if (!target || !target.closest || !target.closest('.pinn-auth-screen')) return;
if (!/^(INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) return;
[80, 350, 700].forEach(ms => setTimeout(() => {
if (document.activeElement !== target) return;
fitAuthScreensToViewport();
try { target.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) { target.scrollIntoView(); }
}, ms));
}
if (window.visualViewport) {
window.visualViewport.addEventListener('resize', fitAuthScreensToViewport);
window.visualViewport.addEventListener('scroll', fitAuthScreensToViewport);
}
document.addEventListener('focusin', (ev) => scrollFocusedAuthField(ev.target));
document.addEventListener('focusout', () => setTimeout(fitAuthScreensToViewport, 150));


const KB_NO_KEYBOARD_TYPES = /^(checkbox|radio|range|color|button|submit|reset|file|hidden|image)$/i;
function isKeyboardField(el) {
if (!el || !el.tagName) return false;
if (el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return !el.disabled;
if (el.tagName === 'INPUT') return !el.disabled && !el.readOnly && !KB_NO_KEYBOARD_TYPES.test(el.type || 'text');
return !!el.isContentEditable;
}
function isKeyboardFieldHandledElsewhere(el) {
return !!(el.closest('.pinn-auth-screen') || el.id === 'shoppingAddInput' || el.id === 'globalSearchInput' || el.closest('#shoppingItemModal'));
}
function getKeyboardState() {
const vv = window.visualViewport;
const layoutHeight = Math.max(window.innerHeight, document.documentElement.clientHeight);
if (!vv) return { open: false, vv: null, top: 0, height: layoutHeight, bottom: layoutHeight };
const open = layoutHeight - (vv.height + vv.offsetTop) > 80 || layoutHeight - vv.height > 120;
return { open, vv, top: vv.offsetTop, height: vv.height, bottom: vv.offsetTop + vv.height };
}
let kbFittedOverlay = null;
let kbFittedAppRoot = false;
function resetKbOverlay() {
if (!kbFittedOverlay) return;
kbFittedOverlay.classList.remove('kb-fit');
kbFittedOverlay.style.top = '';
kbFittedOverlay.style.height = '';
kbFittedOverlay = null;
}
function resetKbAppRoot() {
if (!kbFittedAppRoot) return;
const root = document.getElementById('appRoot');
if (root) { root.style.top = ''; root.style.height = ''; }
kbFittedAppRoot = false;
}
function syncGlobalKeyboardLayout() {
const kb = getKeyboardState();
const active = document.activeElement;
const field = isKeyboardField(active) ? active : null;
document.body.classList.toggle('kb-open', !!(kb.open && field));
if (!kb.open || !field || isKeyboardFieldHandledElsewhere(field)) {
resetKbOverlay();
resetKbAppRoot();
return;
}
const overlay = field.closest('.fixed.inset-0');
if (overlay && overlay !== document.getElementById('appRoot')) {
resetKbAppRoot();
if (kbFittedOverlay && kbFittedOverlay !== overlay) resetKbOverlay();
overlay.classList.add('kb-fit');
overlay.style.top = kb.top + 'px';
overlay.style.height = kb.height + 'px';
kbFittedOverlay = overlay;
} else {
resetKbOverlay();
const root = document.getElementById('appRoot');
if (root) {
root.style.top = kb.top + 'px';
root.style.height = kb.height + 'px';
kbFittedAppRoot = true;
}
}
}
function ensureKeyboardFieldVisible(field) {
if (document.activeElement !== field) return;
const kb = getKeyboardState();
const rect = field.getBoundingClientRect();
const margin = 16;
const hidden = rect.bottom > kb.bottom - margin || rect.top < kb.top + margin;
if (!hidden) return;
try { field.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' }); }
catch (e) { field.scrollIntoView(); }

if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
}
document.addEventListener('focusin', (ev) => {
const field = ev.target;
if (!isKeyboardField(field) || isKeyboardFieldHandledElsewhere(field)) return;

[0, 100, 300, 600, 900].forEach(ms => setTimeout(() => {
if (document.activeElement !== field) return;
syncGlobalKeyboardLayout();
ensureKeyboardFieldVisible(field);
}, ms));
});
document.addEventListener('focusout', () => setTimeout(syncGlobalKeyboardLayout, 150));
if (window.visualViewport) {
window.visualViewport.addEventListener('resize', syncGlobalKeyboardLayout);
window.visualViewport.addEventListener('scroll', syncGlobalKeyboardLayout);
}
window.addEventListener('resize', syncGlobalKeyboardLayout);

document.addEventListener('input', (ev) => {
const field = ev.target;
if (!isKeyboardField(field) || isKeyboardFieldHandledElsewhere(field)) return;
if (getKeyboardState().open) ensureKeyboardFieldVisible(field);
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('keyboard');

;
/* js/tabarrows.js */


(function () {
var SELECTOR = '[role="tablist"], .ls-tabs, .wx-tabs, .fz-type-row, .pw-chips, .fam-chip-row';
var SIZE = 28; 
var EDGE = 4; 
var state = new WeakMap(); 
var scanTimer = null;
function makeArrow(dir) {
var b = document.createElement('button');
b.type = 'button';
b.className = 'tp-arrow tp-' + dir + ' tp-hide';
b.tabIndex = -1;
b.setAttribute('aria-hidden', 'true');
b.textContent = dir === 'l' ? '‹' : '›';
return b;
}

function update(bar) {
var s = state.get(bar);
if (!s) return;
var max = bar.scrollWidth - bar.clientWidth;
var visible = bar.offsetWidth > 0 && bar.offsetHeight > 0 && max > 4;
if (!visible && !s.l) return; 
if (!s.l) {
var parent = bar.parentNode;
if (!parent) return;
if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
s.l = makeArrow('l'); s.r = makeArrow('r');
s.l.addEventListener('click', function (e) { e.preventDefault(); scrollBar(bar, -1); });
s.r.addEventListener('click', function (e) { e.preventDefault(); scrollBar(bar, 1); });
parent.appendChild(s.l); parent.appendChild(s.r);
}
if (!s.l.isConnected && bar.parentNode) { bar.parentNode.appendChild(s.l); bar.parentNode.appendChild(s.r); }
var top = bar.offsetTop + Math.max(0, (bar.offsetHeight - SIZE) / 2);
s.l.style.top = s.r.style.top = top + 'px';
s.l.style.left = (bar.offsetLeft + EDGE) + 'px';
s.r.style.left = (bar.offsetLeft + bar.offsetWidth - SIZE - EDGE) + 'px';
s.l.classList.toggle('tp-hide', !(visible && bar.scrollLeft > 2));
s.r.classList.toggle('tp-hide', !(visible && bar.scrollLeft < max - 2));
}

function scrollBar(bar, dir) {
var kids = Array.prototype.filter.call(bar.children, function (c) { return c.offsetWidth > 0 && !c.classList.contains('tp-arrow'); });
var br = bar.getBoundingClientRect(), cur = bar.scrollLeft, pad = 6;
var target;
if (kids.length) {
var pos = kids.map(function (c) { var r = c.getBoundingClientRect(); return { l: r.left - br.left + cur, r: r.right - br.left + cur }; });
var padL = parseFloat(getComputedStyle(bar).paddingLeft) || 0;
var lo = pos[0].l - padL - 12 <= 0 ? 0 : pos[0].l - pad;
var hi = Math.max(lo, Math.min(bar.scrollWidth - bar.clientWidth, pos[pos.length - 1].r - bar.clientWidth + pad + 12));
if (dir > 0) {
var next = pos.filter(function (q) { return q.r > cur + bar.clientWidth + 1; })[0];
target = next ? next.l - pad : hi;
} else {
var prev = pos.filter(function (q) { return q.l < cur - 1; });
var last = prev[prev.length - 1];
target = last ? last.r - bar.clientWidth + pad : lo;
}
target = Math.min(hi, Math.max(lo, target));
} else {
target = cur + dir * Math.max(80, Math.round(bar.clientWidth * 0.66));
}
try { bar.scrollTo({ left: target, behavior: 'smooth' }); } catch (e) { bar.scrollLeft = target; }
}

function keepActiveVisible(bar) {
var a = bar.querySelector('[aria-selected="true"], .active, .is-active, .on');
if (!a || a.parentNode !== bar) return;
var br = bar.getBoundingClientRect(), ar = a.getBoundingClientRect();
var left = ar.left - br.left + bar.scrollLeft, right = left + ar.width;
var pad = SIZE + EDGE + 4;
if (left < bar.scrollLeft + pad) bar.scrollTo({ left: Math.max(0, left - pad), behavior: 'smooth' });
else if (right > bar.scrollLeft + bar.clientWidth - pad) bar.scrollTo({ left: right - bar.clientWidth + pad, behavior: 'smooth' });
}
function enhance(bar) {
if (state.has(bar)) return;

if (bar.matches('.biz-tabs, [data-no-tab-arrows]')) return;
state.set(bar, { l: null, r: null });
bar.classList.add('tp-bar');
var upd = function () { update(bar); };
bar.addEventListener('scroll', upd, { passive: true });
bar.addEventListener('click', function () { setTimeout(function () { keepActiveVisible(bar); upd(); }, 60); });
if (window.ResizeObserver) new ResizeObserver(upd).observe(bar);
new MutationObserver(function () { requestAnimationFrame(upd); }).observe(bar, { childList: true, subtree: true, characterData: true });
upd();
setTimeout(upd, 400); 
}



var BLEED_SELECTOR = SELECTOR + ', .pw-tile-strip, .kz-grid.one-row, .ov-fam-row, #recipeWeekSlider, #recipeCookSlider, #recipeFavSlider';
function bleedOne(el, force) {
var on = el.classList.contains('tp-bleed');
if (on && !force && el.getAttribute('data-bleed-w') === String(window.innerWidth)) return;
if (on) el.classList.remove('tp-bleed');
var r = el.getBoundingClientRect();
if (r.width < 50) return;
var l = r.left, rt = window.innerWidth - r.right;
if (l < 0.5 || rt < 0.5 || l > 40 || rt > 40) return;
el.style.setProperty('--bl', Math.round(l) + 'px');
el.style.setProperty('--br', Math.round(rt) + 'px');
el.setAttribute('data-bleed-w', String(window.innerWidth));
el.classList.add('tp-bleed');
}


var bleedWatch = window.ResizeObserver ? new ResizeObserver(function (entries) {
if (!document.body.classList.contains('mobile-mode')) return;
for (var k = 0; k < entries.length; k++) bleedOne(entries[k].target, false);
}) : null;
var bleedWatched = new WeakSet();
function bleedAll(force) {
var els = document.querySelectorAll(BLEED_SELECTOR);
var phone = document.body.classList.contains('mobile-mode');
for (var i = 0; i < els.length; i++) {
if (bleedWatch && !bleedWatched.has(els[i])) { bleedWatched.add(els[i]); bleedWatch.observe(els[i]); }
if (phone) bleedOne(els[i], force);
else if (els[i].classList.contains('tp-bleed')) els[i].classList.remove('tp-bleed');
}
}
function scan() {
scanTimer = null;
var bars = document.querySelectorAll(SELECTOR);
for (var i = 0; i < bars.length; i++) enhance(bars[i]);
bleedAll(false);
}
function scheduleScan() { if (!scanTimer) scanTimer = setTimeout(scan, 200); }
function start() {
scan();
new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
window.addEventListener('resize', function () {
var bars = document.querySelectorAll('.tp-bar');
for (var i = 0; i < bars.length; i++) update(bars[i]);
bleedAll(true);
for (var j = 0; j < bars.length; j++) update(bars[j]);
});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('tabarrows');

;
/* js/loginscreen.js */


 
const LS_SAVED_FAMILIES = 'pinn.savedFamilies';
const LS_LAST_FAMILY = 'pinn.lastFamily';
const FAMILY_OTHER = '__andere__';
function readSavedFamilies() {
try {
const list = JSON.parse(localStorage.getItem(LS_SAVED_FAMILIES) || '[]');
return Array.isArray(list) ? list.filter(n => typeof n === 'string' && n.trim()) : [];
} catch (e) { return []; }
}
function writeSavedFamilies(list) {
try { localStorage.setItem(LS_SAVED_FAMILIES, JSON.stringify(list.slice(0, 12))); } catch (e) {   }
}
function rememberFamily(name) {
const list = readSavedFamilies().filter(n => n.toLowerCase() !== name.toLowerCase());
list.unshift(name);
writeSavedFamilies(list);
}
function forgetFamily(name) {
writeSavedFamilies(readSavedFamilies().filter(n => n.toLowerCase() !== String(name).toLowerCase()));
}
function lastProfileKey(familyName) {
return 'pinn.lastProfile.' + String(familyName || '').toLowerCase();
}

async function loginRequest(payload) {
let res;
try {
res = await fetch('/api/pinn/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), cache: 'no-store' });
} catch (e) {
const err = new Error(tk('common.noConnectionVpn'));
err.offline = true;
throw err;
}
const body = await res.json().catch(() => ({}));


if ((window.PINN_VOCAB ? PINN_VOCAB.value('errorCode', body.code) : body.code) === 'start_password') throw new Error(tk('login.startPasswordOutside'));
if (!res.ok || !body.token) throw new Error(body.error || tk('login.failed'));
pb.authStore.save(body.token, body.record);
}
function showLoginScreen() {
return new Promise(resolve => {
const screen = document.getElementById('loginScreen');
const familyForm = document.getElementById('loginFamilyForm');
const familySelectWrap = document.getElementById('loginFamilySelectWrap');
const familySelect = document.getElementById('loginFamilySelect');
const familyInput = document.getElementById('loginFamilyInput');
const familySaveWrap = document.getElementById('loginFamilySaveWrap');
const familySave = document.getElementById('loginFamilySave');
const familyErr = document.getElementById('loginFamilyError');
const familyBtn = document.getElementById('loginFamilySubmit');
const form = document.getElementById('loginForm');
const familyBar = document.getElementById('loginFamilyBar');
const profileWrap = document.getElementById('loginProfileWrap');
const select = document.getElementById('loginProfileSelect');
const pw = document.getElementById('loginPassword');
const err = document.getElementById('loginError');
const btn = document.getElementById('loginSubmit');
const subtitle = document.getElementById('loginSubtitle');
const rememberWrap = document.getElementById('loginRememberWrap');
const toggleCreateBtn = document.getElementById('loginToggleCreateBtn');
const mainAdminBtn = document.getElementById('loginMainAdminBtn');
const createSection = document.getElementById('loginCreateAccountSection');
screen.classList.remove('hidden');
if (typeof window.pinnBootSplashHide === 'function') window.pinnBootSplashHide();
let mode = 'family'; 
let familyName = ''; 
let creatingAccount = false;
let setupOpen = false; 
const setupHint = document.getElementById('loginSetupHint');
function renderSetupHint() {
const show = setupOpen && (mode === 'family' || mode === 'main');
setupHint.classList.toggle('hidden', !show);
if (!show) return;
document.getElementById('loginSetupHintText').textContent = pinnSetupText(mode === 'main' ? 'loginMain' : 'loginHint');
const hb = document.getElementById('loginSetupHintBtn');
hb.classList.toggle('hidden', mode !== 'family');
hb.textContent = pinnSetupText('loginBtn');
hb.onclick = () => { blurActive(); creatingAccount = false; form.classList.remove('hidden'); setMode('main'); };
}
fetch('/api/pinn/setup/open', { cache: 'no-store' })
.then(r => (r.ok ? r.json() : null))
.then(o => { setupOpen = !!(o && o.open); renderSetupHint(); })
.catch(() => {   });
function blurActive() { try { document.activeElement && document.activeElement.blur(); } catch (e) {   } }
function renderFamilyChoice() {
const saved = readSavedFamilies();
let last = '';
try { last = localStorage.getItem(LS_LAST_FAMILY) || ''; } catch (e) {   }
if (saved.length) {
familySelect.innerHTML = saved.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('') +
`<option value="${FAMILY_OTHER}">${escapeHtml(tk('login.otherFamily'))}</option>`;
const pick = saved.find(n => n.toLowerCase() === last.toLowerCase()) || saved[0];
familySelect.value = pick;
familySelectWrap.classList.remove('hidden');
} else {
familySelect.innerHTML = '';
familySelectWrap.classList.add('hidden');
}
applyFamilyInputVisibility();
}
function typingNewFamily() {
return familySelectWrap.classList.contains('hidden') || familySelect.value === FAMILY_OTHER;
}
function applyFamilyInputVisibility() {
const typing = typingNewFamily();
familyInput.classList.toggle('hidden', !typing);
familySaveWrap.classList.toggle('hidden', !typing);
document.getElementById('loginFamilyForgetBtn').classList.toggle('hidden', typing);
}
function setMode(next) {
mode = next;
err.classList.add('hidden');
familyErr.classList.add('hidden');
createSection.classList.add('hidden');
familyForm.classList.toggle('hidden', mode !== 'family');
form.classList.toggle('hidden', mode === 'family');
familyBar.classList.toggle('hidden', mode !== 'profile');
profileWrap.classList.toggle('hidden', mode !== 'profile');
toggleCreateBtn.classList.toggle('hidden', mode !== 'profile');
mainAdminBtn.textContent = mode === 'main' ? tk('login.backToFamilyLogin') : tk('login.asMainAdmin');
if (mode === 'family') {
creatingAccount = false;
subtitle.textContent = tk('login.chooseFamily');
renderFamilyChoice();
} else if (mode === 'main') {
creatingAccount = false;
subtitle.textContent = tk('login.mainAdminLogin');
} else {
subtitle.textContent = creatingAccount ? tk('login.adminRequired') : tk('login.pleaseLogIn');
}
btn.textContent = creatingAccount ? tk('login.asAdmin') : tk('common.logIn');
rememberWrap.classList.toggle('hidden', creatingAccount);
toggleCreateBtn.textContent = creatingAccount ? tk('common.cancel') : tk('login.createNewAccount');
pw.value = '';
renderSetupHint();
}
familySelect.onchange = () => {
applyFamilyInputVisibility();
if (typingNewFamily()) { familyInput.value = ''; familyInput.focus(); }
};
document.getElementById('loginFamilyForgetBtn').onclick = () => {
const name = familySelect.value;
if (!name || name === FAMILY_OTHER) return;
if (!confirm(tk('login.forgetFamilyConfirm', { name }))) return;
forgetFamily(name);
renderFamilyChoice();
};
familyForm.onsubmit = async (ev) => {
ev.preventDefault();
const typed = typingNewFamily();
const name = (typed ? familyInput.value : familySelect.value).replace(/\s+/g, ' ').trim();
if (!name) { familyInput.focus(); return; }
familyErr.classList.add('hidden');
familyBtn.disabled = true;
familyBtn.textContent = tk('login.searching');
try {
let res;
try {
res = await fetch('/api/pinn/family?name=' + encodeURIComponent(name), { cache: 'no-store' });
} catch (e) {
throw new Error(tk('common.noConnectionVpn'));
}
const data = await res.json().catch(() => ({}));
if (!res.ok) throw new Error(res.status === 404 ? tk('login.familyUnknown', { name }) : (data.error || tk('login.familyLoadFailed')));
familyName = data.name || name;
const saved = readSavedFamilies();
if (typed ? familySave.checked : true) {

if (!typed) forgetFamily(name);
rememberFamily(familyName);
} else if (saved.some(n => n.toLowerCase() === familyName.toLowerCase())) {
rememberFamily(familyName);
}
try { localStorage.setItem(LS_LAST_FAMILY, familyName); } catch (e) {   }
const names = data.profiles || [];
select.innerHTML = names.map(n => `<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join('');
let last = null;
try { last = localStorage.getItem(lastProfileKey(familyName)); } catch (e) {   }
if (last && names.includes(last)) select.value = last;
document.getElementById('loginFamilyName').textContent = familyName;

document.getElementById('loginFamilyLabel').textContent = (data.housing === 'shared_flat' || data.housing === 'wg' || data.wohnform === 'shared_flat' || data.wohnform === 'wg') ? tk('login.flatshare') : tk('login.family');
blurActive();
setMode('profile');
} catch (e) {
familyErr.textContent = e.message;
familyErr.classList.remove('hidden');
} finally {
familyBtn.disabled = false;
familyBtn.textContent = tk('common.next');
}
};
document.getElementById('loginFamilyChangeBtn').onclick = () => { blurActive(); setMode('family'); };
mainAdminBtn.onclick = () => {
blurActive();
creatingAccount = false;
form.classList.remove('hidden');
setMode(mode === 'main' ? 'family' : 'main');
};
toggleCreateBtn.onclick = () => {
creatingAccount = !creatingAccount;
setMode('profile');
};
form.onsubmit = async (ev) => {
ev.preventDefault();
const username = mode === 'main' ? '' : select.value;
const password = pw.value;
if ((mode === 'profile' && !username) || !password) return;
err.classList.add('hidden');
btn.disabled = true;
btn.textContent = tk('login.loggingIn');
try {
await loginRequest(mode === 'main'
? { mainAdmin: true, password }
: { family: familyName, username, password });
if (creatingAccount) {
if (!isCurrentUserAdmin()) {
pb.authStore.clear();
err.textContent = tk('login.onlyAdminsCreate');
err.classList.remove('hidden');
return;
}
blurActive();
pw.value = '';
form.classList.add('hidden');
toggleCreateBtn.classList.add('hidden');
mainAdminBtn.classList.add('hidden');
document.getElementById('loginCreateAdminName').textContent = tk('login.signedInAsAdmin', { name: username });
document.getElementById('loginNewUsername').value = '';
document.getElementById('loginNewPassword').value = '';
document.getElementById('loginCreateError').classList.add('hidden');
document.getElementById('loginCreateSuccess').classList.add('hidden');
createSection.classList.remove('hidden');
return;
}
const remember = document.getElementById('loginRemember').checked;
try {
if (remember) localStorage.removeItem(LS_SESSION_ONLY);
else localStorage.setItem(LS_SESSION_ONLY, '1');
sessionStorage.setItem(SS_SESSION_ALIVE, '1');
if (mode === 'profile') localStorage.setItem(lastProfileKey(familyName), username);
} catch (e) {   }
lastLoginPassword = password;
pw.value = '';
blurActive();
screen.classList.add('hidden');
fitAuthScreensToViewport();

if (typeof window.pinnBootSplashSync === 'function') window.pinnBootSplashSync();
resolve();
} catch (e) {
err.textContent = e.message;
err.classList.remove('hidden');
} finally {
btn.disabled = false;
btn.textContent = creatingAccount ? tk('login.asAdmin') : tk('common.logIn');
}
};
document.getElementById('loginCreateSubmit').onclick = async () => {
const cErr = document.getElementById('loginCreateError');
const cOk = document.getElementById('loginCreateSuccess');
const cBtn = document.getElementById('loginCreateSubmit');
const username = document.getElementById('loginNewUsername').value.trim();
const password = document.getElementById('loginNewPassword').value;
const role = document.getElementById('loginNewRole').value;
cErr.classList.add('hidden');
cOk.classList.add('hidden');
if (!username || !password) return;
cBtn.disabled = true;
cBtn.textContent = tk('login.creating');
try {
const res = await apiFetch('/api/pinn/users/create', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ username, password, role: role })
});
const body = await res.json().catch(() => ({}));
if (res.ok) {
document.getElementById('loginNewUsername').value = '';
document.getElementById('loginNewPassword').value = '';
cOk.textContent = tk('login.accountCreated', { name: username });
cOk.classList.remove('hidden');
} else {
cErr.textContent = body.error || tk('login.accountCreateFailed');
cErr.classList.remove('hidden');
}
} catch (e) {
cErr.textContent = tk('common.noConnectionVpn');
cErr.classList.remove('hidden');
} finally {
cBtn.disabled = false;
cBtn.textContent = tk('login.createAccount');
}
};
document.getElementById('loginCreateDone').onclick = () => {
pb.authStore.clear();
blurActive();
creatingAccount = false;
mainAdminBtn.classList.remove('hidden');

familyForm.classList.remove('hidden');
setMode('family');
if (familyName) {
const saved = readSavedFamilies();
if (saved.includes(familyName)) {
familySelect.value = familyName;
} else {
if (saved.length) familySelect.value = FAMILY_OTHER;
familyInput.value = familyName;
familySave.checked = false;
}
applyFamilyInputVisibility();
familyForm.requestSubmit ? familyForm.requestSubmit() : familyForm.onsubmit(new Event('submit'));
}
};
setMode('family');
});
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('loginscreen');

;
/* js/dashboard.js */




const LS_DASHBOARD = 'pinn.dashboard'; 
const SS_DASH_ACTIVE = 'pinn.dashSession'; 
const SS_DASH_FOREIGN = 'pinn.dashForeign'; 
const SS_DASH_KID = 'pinn.dashKid'; 
const DASH_DEFAULT_TIMEOUT = 5; 
const GUEST_BLOCKED_VIEWS = ['finance', 'documents', 'home', 'settings']; 

const GUEST_SELECTABLE_VIEWS = ['overview', 'calendar', 'tasks', 'recipes', 'pantry', 'lists', 'family'];

const CHILD_BLOCKED_VIEWS = ['finance', 'documents', 'home'];

let lastOverviewCalendarHidden = null;
function readDashboardConfig() {
try {
const c = JSON.parse(localStorage.getItem(LS_DASHBOARD) || 'null');
return (c && typeof c.key === 'string' && c.key.length >= 20) ? c : null;
} catch (e) { return null; }
}
function writeDashboardConfig(cfg) {
try { localStorage.setItem(LS_DASHBOARD, JSON.stringify(cfg)); } catch (e) {   }
}
function clearDashboardConfig() {
try { localStorage.removeItem(LS_DASHBOARD); } catch (e) {   }
}
function ssGet(key) {
try { return sessionStorage.getItem(key); } catch (e) { return null; }
}
function ssSet(key, value) {
try {
if (value == null) sessionStorage.removeItem(key);
else sessionStorage.setItem(key, value);
} catch (e) {   }
}
function isDashboardDevice() { return !!readDashboardConfig(); }


function isOtherFamilyThanDashboard(user) {
const cfg = readDashboardConfig();
const u = user || currentUser();
return !!(cfg && cfg.family && u && u.family && u.family !== cfg.family);
}
function isDashboardSession() { return isDashboardDevice() && ssGet(SS_DASH_ACTIVE) === '1'; }
function dashboardKidMemberId() { return isDashboardSession() ? (ssGet(SS_DASH_KID) || '') : ''; }
function isDashboardKidSession() { return !!dashboardKidMemberId(); }
function isCurrentUserGuest() {
const u = currentUser();
return !!(u && u.role === 'guest');
}



function memberKidsOnly(m) {
return !!(m && isKidPageEnabled(m) && m.kidsOnly !== false);
}

function kidsOnlyActive() {
try {
const u = currentUser();
if (!u || u.role === 'guest' || isCurrentUserAdmin()) return false;
return memberKidsOnly(currentMember());
} catch (e) { return false; }
}


function childLockActive() {
try {
const u = currentUser();
if (!u || u.role === 'guest' || isCurrentUserAdmin()) return false;
const m = currentMember();
return !!(m && (m.childLock || memberKidsOnly(m)));
} catch (e) { return false; }
}

function childLockTaskVisible(a) {
if (!a || !childLockActive()) return true;
const me = currentMember();
if (!me) return false;
return getAssignedMembersForEvent({ description: a.notes != null ? a.notes : a.description }).some(m => m.id === me.id);
}
let childLockTasksState = null; 


function viewNew(view) { return typeof view === 'string' && window.PINN_VOCAB ? PINN_VOCAB.value('view', view) : view; }
function isViewAllowed(view) {
view = viewNew(view);
if (view === 'household') view = 'tasks'; 
if (view === 'account' || view === 'settings') return true;

if (typeof paUnknownView === 'function' && paUnknownView(view)) return false; 

if (CHILD_BLOCKED_VIEWS.includes(view) && childLockActive()) return false;
if (!isCurrentUserGuest()) return true;

if (typeof paGuestReleased === 'function' && !paGuestReleased(view)) return false;
return !GUEST_BLOCKED_VIEWS.includes(view) && !guestHiddenViews.includes(view);
}

const CHILD_LOCK_DELETE_BASE = [
'[id^="delete"]', '[id$="DeleteBtn"]', '#fzdDelete', '#fzlDelete', '#fzvDelete',
'.del-meal', '.del-planned-meal', '.del-task', '.del-settings-member', '.rule-delete', '.kid-edit-del',
'.ma-del-family', '.ma-del-user', '.pw-opt-del', '.pw-msg-del', '.ls-tpl-del', '.doc-tile-del',
'[data-action="delete"]', '[data-pw-act="delete"]', '[data-doc-del]', '[data-deltpl]',
];

let childLockDeleteSel = '';
function childLockDeleteSelector() {
if (childLockDeleteSel) return childLockDeleteSel;
const q = s => '"' + String(s).replace(/["\\]/g, '\\$&') + '"';
const out = CHILD_LOCK_DELETE_BASE.slice();

const keep = [tk('meal.clear'), tk('shop.removeFromSuggestions')].map(x => ':not([aria-label=' + q(x) + '])').join('');
[tk('common.delete'), tk('common.remove')].forEach(w => {
out.push('[aria-label=' + q(w) + ']', '[aria-label^=' + q(w + ' ') + ']' + keep, '[aria-label$=' + q(' ' + w.toLowerCase()) + ']' + keep);
});
childLockDeleteSel = out.join(', ');
return childLockDeleteSel;
}
let childLockToastTimer = null;
function childLockNotice() {
let el = document.getElementById('childLockToast');
if (!el) { el = document.createElement('div'); el.id = 'childLockToast'; document.body.appendChild(el); }
el.textContent = tk('dashboard.childLockDeletingNot');
el.classList.add('show');
clearTimeout(childLockToastTimer);
childLockToastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
document.addEventListener('click', (e) => {
if (!childLockActive()) return;
const t = e.target && e.target.closest ? e.target.closest(childLockDeleteSelector()) : null;
if (!t || t.id === 'pinPadDelete') return;
e.preventDefault();
e.stopImmediatePropagation();
childLockNotice();
}, true);
(function wrapConfirmForChildLock() {
const nativeConfirm = window.confirm.bind(window);
window.confirm = function (msg) {
if (childLockActive() && /l\u00f6sch|entfern/i.test(String(msg || ''))) { childLockNotice(); return false; }
return nativeConfirm(msg);
};
})();


const CHILD_LOCK_EDIT_SELECTOR = [

'#openAddEventModalBtn', '#eventDetailEditBtn', '#memberKidEdit', '#kidRoutineApply', '#kidRoutineDefaults',
'.kid-add-task',

'#addMealOverviewBtn', '.add-meal-btn', '#dayAddMealBtn', '.meal-cooked-btn', '#openRecipeSettingsBtn', '#openRecipeModalBtn',
'#recipeDetailPlanBtn', '#recipeDetailEditBtn', '#recipeDetailAdoptBtn', '.edit-recipe', '.cat-editor-add-btn',

'#openTaskModalBtn', '.edit-task', '#openSmartHomeBtn', '#openHouseholdSettingsBtn', '#openRoomModalBtn',
'.edit-room-btn', '.edit-schedule-btn', '.add-schedule-btn', '.edit-bin-btn', '.add-bin-btn',

'#pinboardArrangeBtn', '#openPinboardEditorBtn', '#pinboardQuick', '#pinboardReplyWrap', '.pw-react', '.pw-add-item',
'[data-pw-act="edit"]', '[data-pw-act="pin"]', '[data-pw-act="archive"]', '[data-pw-act="unarchive"]', '[data-pw-act="cleanup"]',

'#openShoppingPlanBtn', '#openNewShoppingListBtn', '#openShoppingMoveBtn', '#editShoppingListBtn', '#clearDoneShoppingItemsBtn',
'#finishShoppingPlanBtn', '.shop-qty-btn', '#shoppingAddBar', '#shoppingAddInput', '#shoppingAddBtn', '#listsNewBtn', '#listsEditBtn',
'div:has(> div > #listsAddInput)', '#listsAddInput', '#listsAddBtn',

'#openPantrySettingsBtn', '#openPantryItemBtn', '#openPantryScanBtn', '.pantry-step', '.pantry-add-btn', '.pcook-act', '#pantryBestBeforeClear', '.pantry-bc-rm',

'#famSetupBtn', '[data-famact="edit"]', '[data-famact="addplace"]', '[data-famact="address"]', '[data-famact="adddevice"]',
'[data-famact="savedevice"]', '[data-famact="saveplace"]', '[data-famact="savepass"]', '[data-famact="clearpass"]',
'[data-famact="newuid"]', '[data-famact="placehere"]', '[data-famact="placedev"]', '[data-famact="placesearch"]',
'[data-famadd]', '[data-famrm]',

'#saveAddEvent', '#saveAppleCalendar', '#saveAppleCredsBtn', '#saveContractBtn', '#saveContractCategoryBtn', '#saveDocBtn',
'#saveDocCategoryBtn', '#saveExpenseBtn', '#saveFinAllowanceBtn', '#saveFinDepotBtn', '#saveFinGoalBtn', '#saveFinImportBtn',
'#saveFinPocketBtn', '#saveFinScopeBtn', '#saveFinanceSettingsBtn', '#saveGuestModal', '#saveMeal', '#saveMember',
'#savePantryItemBtn', '#savePantrySettingsBtn', '#savePinboardNoteBtn', '#saveRecipeBtn', '#saveRoom', '#saveRoomSchedule',
'#saveShoppingListBtn', '#saveShoppingMainShopBtn', '#saveSmartDevice', '#saveTask', '#saveTrashBin', '#settingsSaveLastName',
'#ccSaveBtn', '#checkoutSaveBtn', '#dashBgSaveBtn', '#finSaveAllBtn', '#finSaveDepositBtn', '#finSaveRateBtn',
'#finSaveUnassigned', '#finSaveWithdrawBtn', '#fzaSave', '#fzdSave', '#fzlSave', '#fzvSave', '#fundEditSaveBtn',
'#fundSettleSaveBtn', '#lsItemSaveBtn', '#lsListSaveBtn', '#pinnCalGClientSave', '#pinnCalSaveBtn', '#planDoneSaveBtn',
'#addRoomScheduleCategoryBtn', '#addSmartActionBtn', '#addSmartDeviceBtn', '#addContractCategoryBtn', '#addDocCategoryBtn',
];

const CHILD_LOCK_EDIT_CLICK_SELECTOR = CHILD_LOCK_EDIT_SELECTOR.filter(sel => !sel.includes(':has(')).join(', ');
(function injectChildLockEditCss() {
const st = document.createElement('style');
st.id = 'childLockEditCss';

st.textContent = CHILD_LOCK_EDIT_SELECTOR.map(sel => `body.child-lock ${sel} { display: none !important; }`).join('\n');
document.head.appendChild(st);
})();
function childLockEditNotice() {
let el = document.getElementById('childLockToast');
if (!el) { el = document.createElement('div'); el.id = 'childLockToast'; document.body.appendChild(el); }
el.textContent = tk('dashboard.childLockAddingEditing');
el.classList.add('show');
clearTimeout(childLockToastTimer);
childLockToastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
function childLockEditBlocked(target) {
if (!target || !target.closest || !childLockActive()) return false;
if (target.closest(CHILD_LOCK_EDIT_CLICK_SELECTOR)) return true;

return !!target.closest('#settingsView .set-body:not(.set-own)');
}
['click', 'pointerdown', 'change', 'input'].forEach(type => {
document.addEventListener(type, (e) => {
if (!childLockEditBlocked(e.target)) return;
e.preventDefault();
e.stopImmediatePropagation();
if (type === 'click') childLockEditNotice();
}, true);
});
document.addEventListener('keydown', (e) => {
if (!childLockEditBlocked(e.target)) return;
if (e.key === 'Tab' || e.key === 'Escape') return;
e.preventDefault();
e.stopImmediatePropagation();
}, true);
document.addEventListener('focusin', (e) => {
if (childLockEditBlocked(e.target) && e.target.blur) e.target.blur();
}, true);





window.addEventListener('DOMContentLoaded', function wrapEditorsForChildLock() {
const guard = (fn) => function (...args) {
if (childLockActive()) { childLockEditNotice(); return; }
return fn.apply(this, args);
};
try { openTaskModal = guard(openTaskModal); } catch (e) { console.warn('Child lock: openTaskModal missing', e); }
try { openEditTaskModal = guard(openEditTaskModal); } catch (e) { console.warn('Child lock: openEditTaskModal missing', e); }
try { openAddEventModal = guard(openAddEventModal); } catch (e) { console.warn('Child lock: openAddEventModal missing', e); }
try { openMealModal = guard(openMealModal); } catch (e) { console.warn('Child lock: openMealModal missing', e); }
});

function isCalendarHiddenForGuest() {
return isCurrentUserGuest() && !isViewAllowed('calendar');
}


function settingsFullAccess() {
try { return !isCurrentUserGuest(); } catch (e) { return true; }
}

function firstAllowedView() {
return ['overview', ...GUEST_SELECTABLE_VIEWS].find(isViewAllowed) || 'account';
}
function roleLabel(role) {
return tk(role === 'admin' ? 'common.admin' : role === 'guest' ? 'dashboard.guest' : 'common.member');
}

function canBeDashboardDevice() {
return deviceLabel() === 'iPad' || !isMobile();
}
function dashboardTimeoutMinutes() {
const c = readDashboardConfig();
if (!c) return 0;
const n = Number(c.timeout);
return Number.isFinite(n) && n >= 0 ? n : DASH_DEFAULT_TIMEOUT;
}



function returnToDashboard() {
try { resumeRemember(); } catch (e) {   }
ssSet(SS_DASH_ACTIVE, null);
ssSet(SS_DASH_FOREIGN, null);
ssSet(SS_DASH_KID, null);
pb.authStore.clear();
location.reload();
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('dashboard');

;
/* js/dashboardbackground.js */




const LS_DASH_BG = 'pinn.dashBg'; 
const DASH_BG_DB = 'pinn-dashboard';
const DASH_BG_STORE = 'background'; 
const DASH_BG_FORMER_STORE = 'hintergrund';
const DASH_BG_MAX_CHARS = 2500000; 
const DASH_BG_GRADIENTS = [
{ id: 'dawn', get label() { return tk('dashBg.grad.dawn'); }, dark: false, css: 'linear-gradient(160deg, #FDE7C8 0%, #F7C6C7 55%, #C9D7F2 100%)' },
{ id: 'sun', get label() { return tk('dashBg.grad.sun'); }, dark: false, css: 'linear-gradient(160deg, #FFF1B8 0%, #FFC98A 55%, #FF9E8A 100%)' },
{ id: 'lavender', get label() { return tk('dashBg.grad.lavender'); }, dark: false, css: 'linear-gradient(160deg, #EFE8FA 0%, #CFC2EE 55%, #F4D6E7 100%)' },
{ id: 'mint', get label() { return tk('dashBg.grad.mint'); }, dark: false, css: 'linear-gradient(160deg, #E4F4EC 0%, #BFE3D2 55%, #D6ECF5 100%)' },
{ id: 'forest', get label() { return tk('dashBg.grad.forest'); }, dark: true, css: 'linear-gradient(160deg, #22382F 0%, #3E6154 55%, #7E9C86 100%)' },
{ id: 'sea', get label() { return tk('dashBg.grad.sea'); }, dark: true, css: 'linear-gradient(160deg, #173352 0%, #2A6689 55%, #5FB0C4 100%)' },
{ id: 'evening', get label() { return tk('dashBg.grad.evening'); }, dark: true, css: 'linear-gradient(160deg, #2B2447 0%, #6A3F6E 55%, #D07A6B 100%)' },
{ id: 'night', get label() { return tk('dashBg.grad.night'); }, dark: true, css: 'linear-gradient(160deg, #15161F 0%, #2C2F4A 55%, #4C426B 100%)' },
];
const DASH_BG_COLORS = ['#F6F3EC', '#FFE8CC', '#DCEBF7', '#E3F1E6', '#2F4B41', '#1E3A5F', '#5B3F66', '#8A4B2A', '#25231F'];



const DASH_BG_FORMER_KINDS = { farbe: 'color', verlauf: 'gradient', bild: 'image' };
function defaultDashBgStyle() {
return { kind: 'standard', color: '#2F4B41', gradient: 'dawn', dim: 25 };
}
function cleanDashBgStyle(style) {
const d = defaultDashBgStyle();
const s = (style && typeof style === 'object') ? style : {};
let k = s.kind !== undefined ? s.kind : s.art;
if (DASH_BG_FORMER_KINDS[k]) k = DASH_BG_FORMER_KINDS[k];
const kind = ['standard', 'color', 'gradient', 'image'].includes(k) ? k : d.kind;
const c = s.color !== undefined ? s.color : s.farbe;
const color = /^#[0-9a-fA-F]{6}$/.test(String(c || '')) ? String(c).toUpperCase() : d.color;

const g = PINN_VOCAB.value('gradient', s.gradient !== undefined ? s.gradient : s.verlauf);
const gradient = DASH_BG_GRADIENTS.some(x => x.id === g) ? g : d.gradient;
let dim = Number(s.dim !== undefined ? s.dim : s.abdunkeln);
if (!Number.isFinite(dim)) dim = d.dim;
return { kind, color, gradient, dim: Math.max(0, Math.min(70, Math.round(dim))) };
}
function dashColorIsDark(hex) {
const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || ''));
if (!m) return false;
const lin = (v) => { v = parseInt(v, 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const l = 0.2126 * lin(m[1]) + 0.7152 * lin(m[2]) + 0.0722 * lin(m[3]);
return l < 0.33;
}

function applyDashBackground(layer, holder, style, imageUrl) {
if (!layer) return;
const s = cleanDashBgStyle(style);
let on = false;
let dark = false;
layer.style.background = '';
layer.style.backgroundImage = '';
layer.style.setProperty('--dash-dim', '0');
if (s.kind === 'color') {
layer.style.background = s.color;
on = true;
dark = dashColorIsDark(s.color);
} else if (s.kind === 'gradient') {
const g = DASH_BG_GRADIENTS.find(x => x.id === s.gradient) || DASH_BG_GRADIENTS[0];
layer.style.background = g.css;
on = true;
dark = g.dark;
} else if (s.kind === 'image' && imageUrl) {
layer.style.backgroundImage = `url("${String(imageUrl).replace(/"/g, '%22')}")`;
layer.style.setProperty('--dash-dim', String(s.dim / 100));
on = true;
dark = true;
}
layer.classList.toggle('on', on);
if (holder) holder.classList.toggle('dash-on-dark', on && dark);
}
function readDashBgMeta() {
try {
const m = JSON.parse(localStorage.getItem(LS_DASH_BG) || 'null');
return (m && typeof m === 'object') ? m : null;
} catch (e) { return null; }
}
function writeDashBgMeta(meta) {
try {
if (meta) localStorage.setItem(LS_DASH_BG, JSON.stringify(meta));
else localStorage.removeItem(LS_DASH_BG);
} catch (e) {   }
}

function dashBgDb() {
return new Promise((resolve, reject) => {
if (!window.indexedDB) { reject(new Error('IndexedDB not available')); return; }
const req = indexedDB.open(DASH_BG_DB, 2);
req.onupgradeneeded = () => {
const db = req.result;
let store = null;
try { store = db.createObjectStore(DASH_BG_STORE); } catch (e) {   }

if (store && db.objectStoreNames.contains(DASH_BG_FORMER_STORE)) {
const former = req.transaction.objectStore(DASH_BG_FORMER_STORE);
const get = former.get('bild');
get.onsuccess = () => {
if (typeof get.result === 'string' && get.result) store.put(get.result, 'image');
try { db.deleteObjectStore(DASH_BG_FORMER_STORE); } catch (e) {   }
};
}
};
req.onsuccess = () => resolve(req.result);
req.onerror = () => reject(req.error || new Error('IndexedDB not available'));
});
}
async function dashBgImageGet() {
try {
const db = await dashBgDb();
return await new Promise(resolve => {
const tx = db.transaction(DASH_BG_STORE, 'readonly');
const req = tx.objectStore(DASH_BG_STORE).get('image');
req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : '');
req.onerror = () => resolve('');
tx.oncomplete = () => db.close();
});
} catch (e) { return ''; }
}
async function dashBgImagePut(dataUrl) {
try {
const db = await dashBgDb();
return await new Promise(resolve => {
const tx = db.transaction(DASH_BG_STORE, 'readwrite');
const store = tx.objectStore(DASH_BG_STORE);
if (dataUrl) store.put(dataUrl, 'image'); else store.delete('image');
tx.oncomplete = () => { db.close(); resolve(true); };
tx.onerror = () => { db.close(); resolve(false); };
tx.onabort = () => { db.close(); resolve(false); };
});
} catch (e) { return false; }
}

let dashBgObjectUrl = null;
function dashBgToObjectUrl(dataUrl) {
if (dashBgObjectUrl) { try { URL.revokeObjectURL(dashBgObjectUrl); } catch (e) {   } dashBgObjectUrl = null; }
if (!dataUrl) return '';
try {
const comma = dataUrl.indexOf(',');
const mime = (/^data:([^;]+);/.exec(dataUrl) || [])[1] || 'image/jpeg';
const bin = atob(dataUrl.slice(comma + 1));
const bytes = new Uint8Array(bin.length);
for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
dashBgObjectUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
return dashBgObjectUrl;
} catch (e) {
return dataUrl;
}
}

async function applyCachedDashBackground(dash) {
const layer = document.getElementById('dashBg');
const screen = document.getElementById('dashboardScreen');
const meta = readDashBgMeta();
if (!meta || meta.family !== dash.family) { applyDashBackground(layer, screen, null, ''); return; }
const style = cleanDashBgStyle(meta.style);
if (style.kind === 'image') {
const data = await dashBgImageGet();
applyDashBackground(layer, screen, data ? style : defaultDashBgStyle(), data ? dashBgToObjectUrl(data) : '');
return;
}
applyDashBackground(layer, screen, style, '');
}

async function syncDashBackground(dash, background) {
if (!background || typeof background !== 'object') return;
const layer = document.getElementById('dashBg');
const screen = document.getElementById('dashboardScreen');
const style = cleanDashBgStyle(background.style);
const stand = String(background.revision || '');
const meta = readDashBgMeta();
const same = meta && meta.family === dash.family && String(meta.revision || '') === stand;
if (style.kind !== 'image') {
if (!same) {
writeDashBgMeta({ family: dash.family, revision: stand, style, image: false });
await dashBgImagePut('');
}
applyDashBackground(layer, screen, style, '');
return;
}
let data = same ? await dashBgImageGet() : '';
if (!data) {
try {
const res = await fetch('/api/pinn/dashboard/background-image', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: dash.key }), cache: 'no-store',
});
const body = await res.json().catch(() => ({}));
if (res.ok && typeof body.image === 'string' && body.image) {
data = body.image;
await dashBgImagePut(data);
writeDashBgMeta({ family: dash.family, revision: String(body.revision || stand), style: cleanDashBgStyle(body.style || style), image: true });
}
} catch (e) {   }
}
if (data) applyDashBackground(layer, screen, style, dashBgToObjectUrl(data));
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('dashboardbackground');

;
/* js/profilepicker.js */


 


function dashboardAreaData(familyId, name) {
try {
const raw = localStorage.getItem(LS_AREAS_PENDING_KEY);
const all = raw ? JSON.parse(raw) : null;
const p = all && all[name];
if (p && p.family === familyId && p.local && typeof p.local === 'object') return p.local;
} catch (e) {   }
try {
const raw = localStorage.getItem(LS_AREAS_KEY);
const c = raw ? JSON.parse(raw) : null;
if (!c || c.family !== familyId || !c.areas || !c.areas[name]) return null;
const b = c.areas[name].base;
return (b && typeof b === 'object') ? b : null;
} catch (e) { return null; }
}
function dashboardCachedMembers(dash) {
const cache = readCache();
let data = {};
if (cache && cache.data && (!cache.familie || cache.familie === dash.family)) {
data = cache.data;
const pending = readPending();
if (pending && pending.recordId === cache.recordId && pending.local) data = pending.local;
}

const fam = String(dash.family || (cache && cache.familie) || '');
if (fam) {
const settings = dashboardAreaData(fam, 'settings');
const people = dashboardAreaData(fam, 'members');
data = { ...data, ...(settings || {}) };
if (people && Array.isArray(people.members)) data.members = people.members;
}
try {
themeColors = { ...defaultFamilyData().themeColors, ...(data.themeColors || {}) };
applyTheme();
document.documentElement.classList.toggle('dark', !!data.darkMode);
updateThemeColorMeta();
} catch (e) {   }
try {
weatherLocation = { ...defaultFamilyData().weatherLocation, ...(data.weatherLocation || {}) };
} catch (e) {   }
return Array.isArray(data.members) ? data.members : [];
}
function dashAvatarHtml(member, profile, small) {
const cls = 'dash-avatar' + (small ? ' small' : '');
const hasColor = member && member.color && member.color !== 'transparent';
const border = hasColor ? ` style="border-color:${kidAttr(member.color)}"` : '';
if (member && member.photo) return `<div class="${cls}"${border}><img src="${kidAttr(member.photo)}" alt="" /></div>`;
if (member && member.avatar) return `<div class="${cls}"${border}><span>${escapeHtml(member.avatar)}</span></div>`;
if (!member && profile && profile.role === 'guest') return `<div class="${cls}"><span>👋</span></div>`;
const name = (member && member.name) || (profile && profile.username) || '?';
const bg = hasColor ? member.color : '#9A9A92';
const initial = String(name).trim().charAt(0).toUpperCase() || '?';
return `<div class="${cls}"${border}><span class="dash-initial" style="background:${kidAttr(bg)}">${escapeHtml(initial)}</span></div>`;
}

function buildDashboardTiles(profiles, members) {
const used = new Set();
const tiles = [];
members.forEach(m => {
const p = profiles.find(x => x.member === m.id && !used.has(x.id));
if (!p) return;
used.add(p.id);

const kid = typeof p.kidsPage === 'boolean' ? p.kidsPage : ((p.role || 'member') === 'member' && memberKidsOnly(m));
tiles.push({ profile: p, member: m, kid, name: m.name || p.username });
});
profiles
.filter(p => !used.has(p.id))
.sort((a, b) => ((a.role === 'guest') - (b.role === 'guest')) || a.username.localeCompare(b.username))
.forEach(p => tiles.push({ profile: p, member: null, kid: p.kidsPage === true, name: p.username }));
return tiles;
}
 

const DASH_ICON_CHAT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.4a8.6 8.6 0 0 0-7.45 12.9L3.4 20.6l4.4-1.15A8.6 8.6 0 1 0 12 3.4z"/></svg>';
const DASH_ICON_TASK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.2 12.6l4.3 4.3L18.8 7.4"/></svg>';

function dashCountNumber(n) {
return n > 9 ? '9<sup>+</sup>' : String(n);
}

function dashCountsHtml(profile) {
const chats = Math.max(0, Math.floor(Number(profile.chats) || 0));
const tasks = Math.max(0, Math.floor(Number(profile.open) || 0));
if (!chats && !tasks) return '';
let html = '<span class="dash-counts">';
if (chats) html += '<span class="dash-cnt chat" role="img" aria-label="' + escapeHtml(tk('dashboard.unreadChatsCount', { n: chats })) + '">' + DASH_ICON_CHAT + '<b>' + dashCountNumber(chats) + '</b></span>';
if (tasks) html += '<span class="dash-cnt task" role="img" aria-label="' + escapeHtml(tk('dashboard.openTasksCount', { n: tasks })) + '">' + DASH_ICON_TASK + '<b>' + dashCountNumber(tasks) + '</b></span>';
return html + '</span>';
}
let dashClockTimer = null;
let dashWeatherTimer = null;
let dashCountTimer = null;

let dashSecurityKey = '';
function tickDashboardClock() {
const now = new Date();
let clockText = escapeHtml(now.toLocaleTimeString(PINN_I18N.language.locale, { hour: '2-digit', minute: '2-digit' }));
let wxOff = false;
try { wxOff = overviewHidden.includes('weather'); } catch (e) { wxOff = false; }
if (weatherData && !wxOff) clockText += `<span class="dc-sep">|</span><span class="dc-wx">${escapeHtml(tDeg(weatherData.temp))} ${weatherIconForCode(weatherData.code)}</span>`;
document.getElementById('dashClock').innerHTML = clockText;
document.getElementById('dashDate').textContent = now.toLocaleDateString(PINN_I18N.language.locale, { weekday: 'long', day: 'numeric', month: 'long' });
}
function hideDashboardScreen() {
const screen = document.getElementById('dashboardScreen');
if (!screen) return;
screen.classList.add('hidden');
document.getElementById('dashBusy').classList.add('hidden');
clearInterval(dashClockTimer);
dashClockTimer = null;
clearInterval(dashWeatherTimer);
dashWeatherTimer = null;
clearInterval(dashCountTimer);
dashCountTimer = null;

dashSecurityKey = '';
if (typeof paCall === 'function') paCall('security.dashStop');
}


function showDashboardScreen(dash) {
return new Promise(resolve => {
const screen = document.getElementById('dashboardScreen');
const tilesEl = document.getElementById('dashTiles');
const statusWrap = document.getElementById('dashStatusWrap');
const status = document.getElementById('dashStatus');
const busy = document.getElementById('dashBusy');
const busyText = document.getElementById('dashBusyText');
const members = dashboardCachedMembers(dash);
let finished = false;
document.getElementById('dashFamilyName').textContent = dash.familyName || '';
busy.classList.add('hidden');
applyCachedDashBackground(dash);
screen.classList.remove('hidden');
tickDashboardClock();
clearInterval(dashClockTimer);
dashClockTimer = setInterval(tickDashboardClock, 15 * 1000);

homeLoadCache(dash.family);
initWeather();
clearInterval(dashWeatherTimer);
dashWeatherTimer = setInterval(initWeather, 30 * 60 * 1000);


dashSecurityKey = String(dash.key || '');
if (typeof paCall === 'function') paCall('security.dashStart', dashSecurityKey);
function finish(result) {
if (finished) return;
finished = true;
closePinPad();
closePasswordBox();
resolve(result);
}
function deviceGone(message) {
closePinPad();
alert(message || tk('dashboard.deviceGone'));
clearDashboardConfig();
hideDashboardScreen();
finish('invalid');
}
function showStatus(text) {
status.textContent = text;
statusWrap.classList.remove('hidden');
}
async function postDashboard(url, payload) {
let res;
try {
res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), cache: 'no-store' });
} catch (e) {
const err = new Error(tk('common.noConnectionVpn'));
err.offline = true;
throw err;
}
const body = await res.json().catch(() => ({}));
return { res, body };
}
async function load() {
statusWrap.classList.add('hidden');
tilesEl.innerHTML = '<p class="text-sm text-ink/40">' + escapeHtml(tk('dashboard.loadingProfiles')) + '</p>';
let r;
try {
r = await postDashboard('/api/pinn/dashboard/profiles', { key: dash.key });
} catch (e) {
tilesEl.innerHTML = '';
showStatus(e.message);
return;
}
if (r.res.status === 404 && r.body.invalid) { deviceGone(r.body.error); return; }
if (!r.res.ok) {
tilesEl.innerHTML = '';
showStatus(r.body.error || (r.res.status === 404
? tk('dashboard.notSetUp')
: tk('dashboard.profilesFailed')));
return;
}
const famName = r.body.family && r.body.family.name;
if (famName && famName !== dash.familyName) {
dash.familyName = famName;
const saved = readDashboardConfig();
if (saved) writeDashboardConfig({ ...saved, familyName: famName });
document.getElementById('dashFamilyName').textContent = famName;
}
render(Array.isArray(r.body.profiles) ? r.body.profiles : [], countsShown(r.body));
syncDashBackground(dash, r.body.background);

clearInterval(dashCountTimer);
dashCountTimer = countsShown(r.body) ? setInterval(refreshCounts, 60 * 1000) : null;
}

function countsShown(body) {
return body.showCounts === true || (body.showCounts === undefined && body.showOpen === true);
}

async function refreshCounts() {
if (finished || document.visibilityState !== 'visible') return;
if (!document.getElementById('dashPwOverlay').classList.contains('hidden')) return;
try {
const r = await postDashboard('/api/pinn/dashboard/profiles', { key: dash.key });
if (!r.res.ok) return;
if (!document.getElementById('pinPadOverlay') || document.getElementById('pinPadOverlay').classList.contains('hidden')) {
render(Array.isArray(r.body.profiles) ? r.body.profiles : [], countsShown(r.body));
}
} catch (e) {   }
}
function render(profiles, showCounts) {
const tiles = buildDashboardTiles(profiles, members);
if (!tiles.length) {
tilesEl.innerHTML = '<p class="text-sm text-ink/50">' + escapeHtml(tk('dashboard.noProfiles')) + '</p>';
return;
}
tilesEl.innerHTML = tiles.map((t, i) => {
const guest = t.profile.role === 'guest';
const badge = t.kid ? escapeHtml(tk('dashboard.myTasks')) : (guest ? escapeHtml(tk('dashboard.guest')) : '');
const icon = t.kid ? '' : t.profile.pin
? '<span class="dash-lock" aria-label="' + escapeHtml(tk('dashboard.pinProtected')) + '">🔒</span>'
: (needsPassword(t) ? '<span class="dash-key" aria-label="' + escapeHtml(tk('dashboard.passwordFirst')) + '">🔑</span>' : '');
return `<button type="button" class="dash-tile${t.kid ? ' kid' : ''}${guest ? ' guest' : ''}" data-tile="${i}">
          ${icon}
          <span class="dash-avatar-wrap">
            ${dashAvatarHtml(t.member, t.profile)}
          </span>
          <span class="dash-name">${escapeHtml(t.name)}</span>
          ${showCounts ? dashCountsHtml(t.profile) : ''}
          ${badge ? `<span class="dash-badge">${badge}</span>` : ''}
        </button>`;
}).join('');
tilesEl.querySelectorAll('.dash-tile').forEach(btn => btn.addEventListener('click', () => openTile(tiles[Number(btn.dataset.tile)])));
}

function needsPassword(tile) {
return !tile.kid && !tile.profile.pin && tile.profile.role !== 'guest';
}
async function login(tile, pin, password) {
const payload = { key: dash.key, id: tile.profile.id, pin: pin || '' };
if (password) payload.password = password;
const r = await postDashboard('/api/pinn/dashboard/login', payload);
if (r.res.status === 404 && r.body.invalid) { deviceGone(r.body.error); return; }
if (!r.res.ok || !r.body.token) {
let message = r.body.error || tk('dashboard.openFailed');
if (r.res.status === 400 && r.body.password) message = tk('dashboard.wrongPassword');
else if (r.res.status === 400 && r.body.wrong) message = tk('dashboard.wrongPin');
const err = new Error(message);
err.status = r.res.status;
err.needsPassword = r.res.status === 401 && !!r.body.password;
throw err;
}
pb.authStore.save(r.body.token, r.body.record);
ssSet(SS_DASH_ACTIVE, '1');
ssSet(SS_DASH_FOREIGN, null);
ssSet(SS_DASH_KID, tile.kid && tile.member ? tile.member.id : null);
authExpiredHandled = false;
busyText.textContent = tile.kid ? tk('dashboard.helloKid', { name: tile.name }) : tk('dashboard.hello', { name: tile.name });
busy.classList.remove('hidden');
finish('ok');
}
 
function closePasswordBox() {
document.getElementById('dashPwOverlay').classList.add('hidden');
document.getElementById('dashPwInput').value = '';
}
function openPasswordBox(tile) {
const overlay = document.getElementById('dashPwOverlay');
const form = document.getElementById('dashPwForm');
const input = document.getElementById('dashPwInput');
const error = document.getElementById('dashPwError');
const submit = document.getElementById('dashPwSubmit');
document.getElementById('dashPwAvatar').innerHTML = dashAvatarHtml(tile.member, tile.profile, true);
document.getElementById('dashPwName').textContent = tile.name;
document.getElementById('dashPwUser').value = tile.profile.username || '';
input.value = '';
error.textContent = '';
submit.disabled = false;
overlay.classList.remove('hidden');
setTimeout(() => { try { input.focus(); } catch (e) {   } }, 60);
form.onsubmit = async (ev) => {
ev.preventDefault();
const password = input.value;
if (!password) { input.focus(); return; }
submit.disabled = true;
error.textContent = '';
try {
await login(tile, '', password);
closePasswordBox();
} catch (e) {
submit.disabled = false;
input.value = '';
error.textContent = e.message;
form.classList.remove('shake');
void form.offsetWidth; 
form.classList.add('shake');
try { input.focus(); } catch (e2) {   }
}
};
document.getElementById('dashPwCancel').onclick = closePasswordBox;
}
function openPinFor(tile) {
openPinPad({
title: tile.name,
sub: tk('dashboard.enterPin'),
length: tile.profile.pin,
avatarHtml: dashAvatarHtml(tile.member, tile.profile, true),
onComplete: async (pin, pad) => {
try {
await login(tile, pin);
} catch (e) {
pad.fail(e.message);
}
},
});
}
function openTile(tile) {
if (finished || !tile) return;
if (needsPassword(tile)) { openPasswordBox(tile); return; }
if (tile.profile.pin && !tile.kid) { openPinFor(tile); return; }

busyText.textContent = tile.kid ? tk('dashboard.helloKid', { name: tile.name }) : tk('dashboard.opening');
busy.classList.remove('hidden');
login(tile, '').catch(e => {
busy.classList.add('hidden');
if (e.needsPassword) { openPasswordBox(tile); return; } 
if (tile.kid && tile.profile.pin && e.status === 400) { openPinFor(tile); return; } 
alert(e.message);
});
}
document.getElementById('dashRetryBtn').onclick = load;
document.getElementById('dashPasswordLoginBtn').onclick = () => {
hideDashboardScreen();
finish('password');
};
load();
});
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('profilepicker');

;
/* js/pinentry.js */


 
let pinPad = null; 
function renderPinPad() {
if (!pinPad) return;
document.getElementById('pinPadDots').innerHTML = Array.from({ length: pinPad.length },
(_, i) => `<span class="pin-dot${i < pinPad.value.length ? ' on' : ''}"></span>`).join('');
document.querySelectorAll('#pinPadLengths .pin-len-btn').forEach(b => b.classList.toggle('active', Number(b.dataset.pinLen) === pinPad.length));
}
function pinPadApi() {
return {
fail(message) {
if (!pinPad) return;
pinPad.value = '';
document.getElementById('pinPadError').textContent = message || '';
const box = document.getElementById('pinPadBox');
box.classList.remove('shake');
void box.offsetWidth; 
box.classList.add('shake');
if (navigator.vibrate) { try { navigator.vibrate(90); } catch (e) {   } }
renderPinPad();
},
reset(sub) {
if (!pinPad) return;
pinPad.value = '';
if (sub != null) document.getElementById('pinPadSub').textContent = sub;
document.getElementById('pinPadError').textContent = '';
renderPinPad();
},
setSub(text) { document.getElementById('pinPadSub').textContent = text || ''; },
showLengthChoice(on) {
if (!pinPad) return;
pinPad.lengthChoice = !!on;
document.getElementById('pinPadLengths').classList.toggle('hidden', !on);
},
close: closePinPad,
};
}
function openPinPad(opts) {
pinPad = {
length: opts.length === 6 ? 6 : 4, value: '', busy: false, lengthChoice: !!opts.lengthChoice,
onComplete: opts.onComplete, onCancel: opts.onCancel,
};
document.getElementById('pinPadTitle').textContent = opts.title || '';
document.getElementById('pinPadSub').textContent = opts.sub || '';
document.getElementById('pinPadError').textContent = '';

document.getElementById('pinPadCancel').textContent = opts.cancelLabel || tk('common.cancel');
const avatar = document.getElementById('pinPadAvatar');
avatar.innerHTML = opts.avatarHtml || '';
avatar.classList.toggle('hidden', !opts.avatarHtml);
document.getElementById('pinPadLengths').classList.toggle('hidden', !pinPad.lengthChoice);
document.getElementById('pinPadBox').classList.remove('shake', 'busy');
renderPinPad();
document.getElementById('pinPadOverlay').classList.remove('hidden');
try { if (document.activeElement) document.activeElement.blur(); } catch (e) {   }
}
function closePinPad() {
document.getElementById('pinPadOverlay').classList.add('hidden');
pinPad = null;
}
async function pinPadPress(key) {
if (!pinPad || pinPad.busy) return;
if (key === 'del') {
pinPad.value = pinPad.value.slice(0, -1);
renderPinPad();
return;
}
if (!/^\d$/.test(key) || pinPad.value.length >= pinPad.length) return;
if (!pinPad.value) document.getElementById('pinPadError').textContent = '';
pinPad.value += key;
renderPinPad();
if (pinPad.value.length < pinPad.length) return;
const current = pinPad;
const pin = current.value;
current.busy = true;
const box = document.getElementById('pinPadBox');
box.classList.add('busy');
await new Promise(r => setTimeout(r, 140)); 
try {
await current.onComplete(pin, pinPadApi());
} catch (e) {
if (pinPad === current) pinPadApi().fail(e.message || tk('dashboard.pinFailed'));
} finally {
current.busy = false;
box.classList.remove('busy');
}
}
document.querySelectorAll('#pinPadOverlay [data-pin-key]').forEach(b => b.addEventListener('click', () => pinPadPress(b.dataset.pinKey)));
document.getElementById('pinPadDelete').addEventListener('click', () => pinPadPress('del'));
document.getElementById('pinPadCancel').addEventListener('click', () => {
const p = pinPad;
closePinPad();
if (p && p.onCancel) p.onCancel();
});
document.querySelectorAll('#pinPadLengths .pin-len-btn').forEach(b => b.addEventListener('click', () => {
if (!pinPad || pinPad.busy) return;
pinPad.length = Number(b.dataset.pinLen) === 6 ? 6 : 4;
pinPad.value = '';
document.getElementById('pinPadError').textContent = '';
renderPinPad();
}));

document.addEventListener('keydown', (e) => {
if (!pinPad) return;
if (/^\d$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); pinPadPress(e.key); }
else if (e.key === 'Backspace') { e.preventDefault(); e.stopPropagation(); pinPadPress('del'); }
else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); document.getElementById('pinPadCancel').click(); }
}, true);

(window.PINN_PARTS = window.PINN_PARTS || []).push('pinentry');

;
/* js/dashboardsession.js */


 
let dashLastActivity = Date.now();
let dashIdleTimer = null;
function noteDashboardActivity() { dashLastActivity = Date.now(); }
function checkDashboardIdle() {
if (!isDashboardSession()) return;
const minutes = dashboardTimeoutMinutes();
if (!minutes) return;

try { if (typeof paCall === 'function' && paCall('kidpage.keepOpen') === true) return; } catch (e) {   }

try { if (typeof paCallAll === 'function' && paCallAll('dashboard.keepOpen').some(x => x === true)) return; } catch (e) {   }
if (Date.now() - dashLastActivity >= minutes * 60 * 1000) returnToDashboard();
}
function startDashboardIdleWatch() {
noteDashboardActivity();
['pointerdown', 'touchstart', 'keydown', 'wheel', 'scroll'].forEach(ev =>
document.addEventListener(ev, noteDashboardActivity, { capture: true, passive: true }));
clearInterval(dashIdleTimer);
dashIdleTimer = setInterval(checkDashboardIdle, 15 * 1000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkDashboardIdle(); });
}

function applyDashboardChrome() {
const dashSession = isDashboardSession();
document.getElementById('dashHomeBtn').classList.toggle('hidden', !dashSession);
document.getElementById('logoutBtn').textContent = tk(dashSession ? 'app.toProfileSelection' : 'common.logOut');
updateKidPageCloseButton();
}


function updateKidPageCloseButton() {
const kidClose = document.getElementById('kidPageClose');
if (!kidClose) return;
if (isDashboardKidSession() || (isDashboardSession() && kidsOnlyActive())) {
kidClose.textContent = '🏠';
kidClose.setAttribute('aria-label', tk('dashboard.backToProfiles'));
} else if (kidsOnlyActive()) {
kidClose.textContent = '🚪';
kidClose.setAttribute('aria-label', tk('common.logOut'));
} else {
kidClose.textContent = '✕';
kidClose.setAttribute('aria-label', tk('kid.closeKidsPage'));
}
}
document.getElementById('dashHomeBtn').addEventListener('click', returnToDashboard);

function openKidsOnlyPageIfNeeded() {
if (!kidsOnlyActive() || kidPageMemberId) return;
const me = currentMember();
if (me) openKidPage(me.id);
}

function openDashboardKidPageIfNeeded() {
const kidId = dashboardKidMemberId();
if (kidId) {
const m = memberById(kidId);
if (m && memberKidsOnly(m) && !kidPageMemberId) { openKidPage(kidId); return; }
if (!m || !memberKidsOnly(m)) {

returnToDashboard();
return;
}
}
openKidsOnlyPageIfNeeded();
}



function navUpdateDividers() {
const items = [...document.querySelectorAll('#sidebarScroll > .nav-item, #sidebarScroll > .nav-divider')];
let seenVisible = false;
items.forEach((el, i) => {
if (!el.classList.contains('nav-divider')) {
if (!el.classList.contains('hidden')) seenVisible = true;
return;
}
const laterVisible = items.slice(i + 1).some(x => !x.classList.contains('nav-divider') && !x.classList.contains('hidden'));
el.classList.toggle('hidden', !(seenVisible && laterVisible));
});
}
function applyRoleRestrictions() {
document.body.classList.toggle('child-lock', childLockActive());

try {
if (taskRecordsLoaded && (childLockActive() || (childLockTasksState !== null && childLockTasksState !== childLockActive()))) {
rebuildTaskRecords();
renderTasks();
}
} catch (e) {   }
document.querySelectorAll('#sidebar .nav-item').forEach(b => b.classList.toggle('hidden', !isViewAllowed(b.dataset.view)));
navUpdateDividers();
if (typeof nbRefresh === 'function') nbRefresh(); 

try { if (familyRecordId) openKidsOnlyPageIfNeeded(); updateKidPageCloseButton(); } catch (e) {   }
if (typeof currentView !== 'undefined' && currentView && familyRecordId && !isViewAllowed(currentView)) setView(firstAllowedView());

else if (typeof currentView !== 'undefined' && currentView === 'overview' && familyRecordId &&
lastOverviewCalendarHidden !== null && lastOverviewCalendarHidden !== isCalendarHiddenForGuest()) setView('overview');
}

function renderGuestMenuSettings() {
const wrap = document.getElementById('guestMenuWrap');
const list = document.getElementById('guestMenuList');
if (!wrap || !list) return;
wrap.classList.toggle('hidden', !isCurrentUserAdmin());
if (!isCurrentUserAdmin()) return;
const tabs = GUEST_SELECTABLE_VIEWS.map(id => ALL_MENU_TABS.find(t => t.id === id)).filter(Boolean);
list.innerHTML = tabs.map(t => `
    <label class="flex items-center gap-2 px-3 py-2 rounded-lg border border-ink/10 bg-white text-sm cursor-pointer select-none">
      <input type="checkbox" class="guest-menu-check w-4 h-4" data-view="${t.id}" ${guestHiddenViews.includes(t.id) ? '' : 'checked'} />
      <span>${t.icon} ${escapeHtml(t.label)}</span>
    </label>`).join('');
list.querySelectorAll('.guest-menu-check').forEach(cb => cb.addEventListener('change', () => {
const hidden = [...list.querySelectorAll('.guest-menu-check')].filter(x => !x.checked).map(x => x.dataset.view);
guestHiddenViews = GUEST_SELECTABLE_VIEWS.filter(id => hidden.includes(id));
persistState();
document.getElementById('guestMenuStatus').textContent = tk(hidden.length === GUEST_SELECTABLE_VIEWS.length
? 'account.guestMenus.savedOnlyAccount'
: 'common.saved');
}));
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('dashboardsession');

;
/* js/dashboardaccount.js */


 
let dashPinInfo = { own: 0, profiles: {}, required: false };

async function loadDashboardPins() {
try {
const res = await apiFetch('/api/pinn/dashboard/pins', { cache: 'no-store' });
if (res.ok) {
const body = await res.json();
dashPinInfo = { own: Number(body.own) || 0, profiles: body.profiles || {}, required: !!body.required, loaded: true };
if (typeof bioLocked !== 'undefined' && bioLocked && typeof bioOverlayButtons === 'function') bioOverlayButtons();
}
} catch (e) {   }
return dashPinInfo;
}
function renderDashPinSection() {
const guest = isCurrentUserGuest();
document.getElementById('dashPinSection').classList.toggle('hidden', guest);
if (guest) return;
const len = dashPinInfo.own;
document.getElementById('dashPinStatus').textContent = len
? tk('account.pin.protected', { digits: len })
: tk('account.pin.none');
document.getElementById('dashPinSetBtn').textContent = tk(len ? 'account.pin.change' : 'account.pin.set');

document.getElementById('dashPinRemoveBtn').classList.toggle('hidden', !len || !!dashPinInfo.required);
const req = document.getElementById('dashPinRequired');
if (req) req.classList.toggle('hidden', !dashPinInfo.required);
}


function startSetOwnPin(opts = {}) {
let first = null;
let me = null;
try { me = currentMember(); } catch (e) { me = null; } 
const u = currentUser();
const required = !!opts.required;
const firstSub = required ? tk('account.pin.requiredSub') : tk('account.pin.enterNew');
openPinPad({
title: tk(dashPinInfo.own ? 'account.pin.change' : 'account.pin.set'),
sub: firstSub,
length: dashPinInfo.own === 6 ? 6 : 4,
lengthChoice: true,
avatarHtml: dashAvatarHtml(me, u ? { username: u.username, role: u.role } : null, true),
cancelLabel: required ? tk('common.logOut') : '',
onCancel: required ? () => { if (opts.onCancel) opts.onCancel(); } : null,
onComplete: async (pin, pad) => {
if (first === null) {
first = pin;
pad.showLengthChoice(false);
pad.reset(tk('account.pin.repeat'));
return;
}
if (pin !== first) {
first = null;
pad.showLengthChoice(true);
pad.setSub(firstSub);
pad.fail(tk('account.pin.mismatch'));
return;
}
try {
await postJson('/api/pinn/dashboard/pin', { pin });
} catch (e) {
first = null;
pad.showLengthChoice(true);
pad.setSub(firstSub);
pad.fail(e.message);
return;
}
dashPinInfo.own = pin.length;

try { if (typeof lkCachePin === 'function') lkCachePin(pin); } catch (e) {   }
pad.close();
try {
renderDashPinSection();
document.getElementById('dashPinMsg').textContent = tk('account.pin.saved');
} catch (e) {   }
if (opts.onDone) opts.onDone();
},
});
}



async function enforceDashboardPin() {
try {
if (isCurrentUserGuest() || isCurrentUserMainAdmin()) return;
} catch (e) { return; }
const info = await loadDashboardPins();
if (!info.loaded || !info.required || info.own) return;
try { document.getElementById('dashBusy').classList.add('hidden'); } catch (e) {   }
await new Promise(resolve => {
startSetOwnPin({
required: true,
onDone: resolve,
onCancel: () => {
pb.authStore.clear();
try { ssSet(SS_DASH_ACTIVE, null); ssSet(SS_DASH_KID, null); } catch (e) {   }
location.reload();
},
});
});
}

async function dashPinChangeAllowed() {
try { return typeof lkVerifyForChange === 'function' ? await lkVerifyForChange() : true; } catch (e) { return true; }
}
document.getElementById('dashPinSetBtn').addEventListener('click', async () => {
document.getElementById('dashPinMsg').textContent = '';
if (!(await dashPinChangeAllowed())) { document.getElementById('dashPinMsg').textContent = tk('mlock.verifyChange'); return; }
startSetOwnPin({ onDone: () => { if (typeof renderLockCard === 'function') renderLockCard(); } });
});
document.getElementById('dashPinRemoveBtn').addEventListener('click', async () => {
const msg = document.getElementById('dashPinMsg');
if (dashPinInfo.required) { msg.textContent = tk('account.pin.requiredNote'); return; }
if (!(await dashPinChangeAllowed())) { msg.textContent = tk('mlock.verifyChange'); return; }
if (!confirm(tk('account.pin.removeConfirm'))) return;
try {
await postJson('/api/pinn/dashboard/pin', { pin: '' });
dashPinInfo.own = 0;
try { if (typeof lkClearPinCache === 'function') lkClearPinCache(); } catch (e) {   }
renderDashPinSection();
if (typeof renderLockCard === 'function') renderLockCard();
msg.textContent = tk('account.pin.removed');
} catch (e) {
msg.textContent = e.message;
}
});
 
function renderDashDeviceSection() {
const section = document.getElementById('dashDeviceSection');
const cfg = readDashboardConfig();
const show = !isCurrentUserGuest() && (!!cfg || canBeDashboardDevice());
section.classList.toggle('hidden', !show);
if (!show) return;
const admin = isCurrentUserAdmin();
document.getElementById('dashDeviceStatus').textContent = '';
document.getElementById('dashDeviceSetup').classList.toggle('hidden', !!cfg);
document.getElementById('dashDeviceActive').classList.toggle('hidden', !cfg);
if (!cfg) {
document.getElementById('dashDeviceSetupForm').classList.toggle('hidden', !admin);
document.getElementById('dashDeviceNoAdmin').classList.toggle('hidden', admin);
const nameInput = document.getElementById('dashDeviceNameInput');
if (!nameInput.value) nameInput.value = deviceLabel() === 'iPad' ? 'iPad' : '';
document.getElementById('dashDeviceActivateBtn').disabled = false;
return;
}
const other = isOtherFamilyThanDashboard();
document.getElementById('dashDeviceTimeoutRow').classList.toggle('hidden', other);
document.getElementById('dashDeviceBtnRow').classList.toggle('hidden', other);
if (other) {

document.getElementById('dashDeviceActiveText').textContent = tk('account.dashDevice.otherFamily', { family: cfg.familyName || '…' });
document.getElementById('dashDeviceEndHint').classList.add('hidden');
return;
}
document.getElementById('dashDeviceActiveText').textContent = tk('account.dashDevice.active', { name: cfg.name || 'Dashboard' });
const select = document.getElementById('dashTimeoutSelect');
const minutes = String(dashboardTimeoutMinutes());
select.value = [...select.options].some(o => o.value === minutes) ? minutes : String(DASH_DEFAULT_TIMEOUT);
document.getElementById('dashDeviceHomeBtn').classList.toggle('hidden', !isDashboardSession());
document.getElementById('dashDeviceEndBtn').classList.toggle('hidden', !admin);
document.getElementById('dashDeviceEndHint').classList.toggle('hidden', admin);
}
document.getElementById('dashTimeoutSelect').addEventListener('change', (e) => {
const cfg = readDashboardConfig();
if (!cfg) return;
writeDashboardConfig({ ...cfg, timeout: Number(e.target.value) || 0 });
noteDashboardActivity();
document.getElementById('dashDeviceStatus').textContent = tk('common.saved');
});
document.getElementById('dashDeviceHomeBtn').addEventListener('click', returnToDashboard);
document.getElementById('dashDeviceActivateBtn').addEventListener('click', async () => {
if (!isCurrentUserAdmin()) return;
const btn = document.getElementById('dashDeviceActivateBtn');
const status = document.getElementById('dashDeviceStatus');
const name = document.getElementById('dashDeviceNameInput').value.replace(/\s+/g, ' ').trim() || 'Dashboard';
if (!confirm(tk('account.dashDevice.activateConfirm', { name }))) return;
btn.disabled = true;
status.textContent = tk('account.dashDevice.settingUp');
try {
const r = await postJson('/api/pinn/dashboard/activate', { name });
try { await Promise.race([disablePushOnThisDevice(), new Promise(res => setTimeout(res, 3000))]); } catch (e) {   }
const u = currentUser();
writeDashboardConfig({
key: r.key, id: r.id, name: r.name || name,
family: (r.family && r.family.id) || (u && u.family) || '',
familyName: (r.family && r.family.name) || '',
timeout: DASH_DEFAULT_TIMEOUT,
});
returnToDashboard();
} catch (e) {
status.textContent = e.message;
btn.disabled = false;
}
});
document.getElementById('dashDeviceEndBtn').addEventListener('click', async () => {
const cfg = readDashboardConfig();
if (!cfg || !isCurrentUserAdmin()) return;
if (!confirm(tk('account.dashDevice.endConfirm'))) return;
try {
await postJson('/api/pinn/dashboard/device-remove', { id: cfg.id });
} catch (e) {
if (!confirm(tk('account.dashDevice.endServerFailed', { error: e.message }))) return;
}
clearDashboardConfig();
ssSet(SS_DASH_ACTIVE, null);
ssSet(SS_DASH_KID, null);
await logout();
});
 

function renderDashDevicesEmpty() {
const empty = document.getElementById('dashDevicesEmpty');
if (!empty) return;
const sec = document.getElementById('dashDeviceSection');
const wrap = document.getElementById('dashDevicesWrap');
empty.classList.toggle('hidden', !(sec && sec.classList.contains('hidden') && wrap && wrap.classList.contains('hidden')));
}
async function renderDashDeviceList() {
const wrap = document.getElementById('dashDevicesWrap');
const list = document.getElementById('dashDevicesList');
let devices = [];
try {
const res = await apiFetch('/api/pinn/dashboard/devices', { cache: 'no-store' });
if (!res.ok) { wrap.classList.add('hidden'); renderDashDevicesEmpty(); return; }
devices = (await res.json()).devices || [];
} catch (e) {
wrap.classList.add('hidden');
renderDashDevicesEmpty();
return;
}
wrap.classList.toggle('hidden', !devices.length);
renderDashDevicesEmpty();
const cfg = readDashboardConfig();
const fmt = (iso) => {
const d = iso ? new Date(iso) : null;
if (!d || isNaN(d)) return '–';
try { return d.toLocaleDateString(sysLocale()); } catch (e) { return d.toLocaleDateString(); }
};
list.innerHTML = devices.map(d => `
    <div class="flex items-center gap-2 px-3 py-2 rounded-lg border border-ink/10 bg-white">
      <div class="flex-1 min-w-0">
        <p class="text-sm truncate">${escapeHtml(d.name || 'Dashboard')}${cfg && cfg.id === d.id ? ` <span class="text-xs text-ink/40">${escapeHtml(tk('account.dashDevices.thisDevice'))}</span>` : ''}</p>
        <p class="text-xs text-ink/40">${escapeHtml(tk('account.dashDevices.lastUsed', { date: fmt(d.lastSeen) }))}</p>
      </div>
      <button type="button" class="dash-device-remove px-2 py-1 rounded-lg border border-ink/15 text-xs text-red-500 hover:border-red-500 transition" data-id="${kidAttr(d.id)}" data-name="${kidAttr(d.name || 'Dashboard')}">${escapeHtml(tk('common.remove'))}</button>
    </div>`).join('');
list.querySelectorAll('.dash-device-remove').forEach(btn => btn.addEventListener('click', async () => {
const own = cfg && cfg.id === btn.dataset.id;
if (!confirm(own
? tk('account.dashDevices.endOwnConfirm', { name: btn.dataset.name })
: tk('account.dashDevices.removeConfirm', { name: btn.dataset.name }))) return;
try {
await postJson('/api/pinn/dashboard/device-remove', { id: btn.dataset.id });
} catch (e) {
alert(e.message);
return;
}
if (own) {
clearDashboardConfig();
ssSet(SS_DASH_ACTIVE, null);
ssSet(SS_DASH_KID, null);
applyDashboardChrome();
}
renderAccountSettings();
}));
}
 
let dashBgEdit = { style: defaultDashBgStyle(), image: '', imageChanged: false, loaded: false };
function renderDashBgPreview() {
const preview = document.getElementById('dashBgPreview');
const layer = document.getElementById('dashBgPreviewLayer');
const style = dashBgEdit.style;
applyDashBackground(layer, preview, style.kind === 'image' && !dashBgEdit.image ? defaultDashBgStyle() : style, dashBgEdit.image);
}
function renderDashBgControls() {
const style = dashBgEdit.style;
document.querySelectorAll('#dashBgStyleButtons .dash-bg-style-btn').forEach(b => b.classList.toggle('active', b.dataset.bgStyle === style.kind));
document.getElementById('dashBgColorBox').classList.toggle('hidden', style.kind !== 'color');
document.getElementById('dashBgGradientBox').classList.toggle('hidden', style.kind !== 'gradient');
document.getElementById('dashBgImageBox').classList.toggle('hidden', style.kind !== 'image');
document.getElementById('dashBgColorList').innerHTML = DASH_BG_COLORS.map(c =>
`<button type="button" class="dash-bg-swatch${c === style.color ? ' active' : ''}" data-bg-color="${c}" style="background:${c}" aria-label="${kidAttr(tk('account.dashBg.colorLabel', { color: c }))}"></button>`).join('');
document.getElementById('dashBgColorInput').value = style.color.toLowerCase();
document.getElementById('dashBgGradientBox').innerHTML = DASH_BG_GRADIENTS.map(g =>
`<button type="button" class="dash-bg-swatch gradient${g.id === style.gradient ? ' active' : ''}" data-bg-gradient="${g.id}" style="background:${g.css}" title="${kidAttr(g.label)}" aria-label="${kidAttr(g.label)}"></button>`).join('');
document.getElementById('dashBgPickLabel').textContent = tk(dashBgEdit.image ? 'account.dashBg.pickOtherImage' : 'account.dashBg.pickImage');
document.getElementById('dashBgImageRemoveBtn').classList.toggle('hidden', !dashBgEdit.image);
document.getElementById('dashBgDim').value = String(style.dim);
document.getElementById('dashBgDimValue').textContent = style.dim + ' %';
document.getElementById('dashBgSaveBtn').disabled = !dashBgEdit.loaded;
renderDashBgPreview();
}

function renderDashCountSetting() {
const wrap = document.getElementById('dashCountWrap');
const check = document.getElementById('dashCountCheck');
if (!wrap || !check) return;
wrap.classList.toggle('hidden', !isCurrentUserAdmin());
if (!isCurrentUserAdmin()) return;
check.checked = dashboardCounts !== false;
check.onchange = () => {
dashboardCounts = check.checked;
persistState();
document.getElementById('dashCountStatus').textContent = tk('common.saved');
};
}
async function renderDashBgSettings() {
const wrap = document.getElementById('dashBgWrap');
if (!wrap) return;
const show = isCurrentUserAdmin();
wrap.classList.toggle('hidden', !show);
if (!show) return;
const status = document.getElementById('dashBgStatus');
const famTitle = document.getElementById('dashBgPreviewTitle');
const famText = (document.getElementById('accountFamily').textContent || '').trim();
famTitle.textContent = famText || tk('app.family');
dashBgEdit.loaded = false;
status.textContent = tk('common.loading');
renderDashBgControls();
try {
const res = await apiFetch('/api/pinn/dashboard/background', { cache: 'no-store' });
const body = await res.json().catch(() => ({}));
if (!res.ok) throw new Error(body.error || tk(res.status === 404 ? 'account.dashBg.serverOld' : 'account.dashBg.loadFailed'));
dashBgEdit = { style: cleanDashBgStyle(body.style), image: typeof body.image === 'string' ? body.image : '', imageChanged: false, loaded: true };
if (dashBgEdit.style.kind === 'image' && !dashBgEdit.image) dashBgEdit.style.kind = 'standard';
status.textContent = '';
} catch (e) {
status.textContent = e.message && !/fetch|network|load failed/i.test(e.message)
? e.message
: tk('account.dashBg.offline');
}
const t = (document.getElementById('accountFamily').textContent || '').trim();
if (t) famTitle.textContent = t;
renderDashBgControls();
}

function readDashBgImageFile(file) {
return new Promise((resolve, reject) => {
if (!file || !/^image\//.test(file.type || 'image/')) { reject(new Error(tk('account.dashBg.notAnImage'))); return; }
const url = URL.createObjectURL(file);
const img = new Image();
img.onerror = () => { URL.revokeObjectURL(url); reject(new Error(tk('account.dashBg.unreadable'))); };
img.onload = () => {
URL.revokeObjectURL(url);
let max = 2048;
let quality = 0.82;
for (let attempt = 0; attempt < 8; attempt++) {
const scale = Math.min(1, max / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
const canvas = document.createElement('canvas');
canvas.width = w; canvas.height = h;
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#fff';
ctx.fillRect(0, 0, w, h);
ctx.drawImage(img, 0, 0, w, h);
const data = canvas.toDataURL('image/jpeg', quality);
if (data.length <= DASH_BG_MAX_CHARS && /^data:image\/jpeg;base64,/.test(data)) { resolve(data); return; }
if (quality > 0.6) quality -= 0.1; else max = Math.round(max * 0.8);
}
reject(new Error(tk('account.dashBg.tooLarge')));
};
img.src = url;
});
}
(function initDashBgSettings() {
const status = () => document.getElementById('dashBgStatus');
document.getElementById('dashBgStyleButtons').addEventListener('click', (e) => {
const btn = e.target.closest('[data-bg-style]');
if (!btn) return;
dashBgEdit.style.kind = btn.dataset.bgStyle;
status().textContent = dashBgEdit.style.kind === 'image' && !dashBgEdit.image ? tk('account.dashBg.chooseNow') : '';
renderDashBgControls();
});
document.getElementById('dashBgColorList').addEventListener('click', (e) => {
const btn = e.target.closest('[data-bg-color]');
if (!btn) return;
dashBgEdit.style.color = btn.dataset.bgColor;
renderDashBgControls();
});
document.getElementById('dashBgColorInput').addEventListener('input', (e) => {
const v = String(e.target.value || '').toUpperCase();
if (!/^#[0-9A-F]{6}$/.test(v)) return;
dashBgEdit.style.color = v;
document.querySelectorAll('#dashBgColorList .dash-bg-swatch').forEach(b => b.classList.toggle('active', b.dataset.bgColor === v));
renderDashBgPreview();
});
document.getElementById('dashBgGradientBox').addEventListener('click', (e) => {
const btn = e.target.closest('[data-bg-gradient]');
if (!btn) return;
dashBgEdit.style.gradient = btn.dataset.bgGradient;
renderDashBgControls();
});
document.getElementById('dashBgDim').addEventListener('input', (e) => {
dashBgEdit.style.dim = Number(e.target.value) || 0;
document.getElementById('dashBgDimValue').textContent = dashBgEdit.style.dim + ' %';
renderDashBgPreview();
});
document.getElementById('dashBgFileInput').addEventListener('change', async (e) => {
const file = e.target.files && e.target.files[0];
e.target.value = '';
if (!file) return;
status().textContent = tk('account.dashBg.preparing');
try {
dashBgEdit.image = await readDashBgImageFile(file);
dashBgEdit.imageChanged = true;
dashBgEdit.style.kind = 'image';
status().textContent = tk('account.dashBg.imageReady');
} catch (err) {
status().textContent = err.message;
}
renderDashBgControls();
});
document.getElementById('dashBgImageRemoveBtn').addEventListener('click', () => {
if (!confirm(tk('account.dashBg.removeConfirm'))) return;
dashBgEdit.image = '';
dashBgEdit.imageChanged = true;
if (dashBgEdit.style.kind === 'image') dashBgEdit.style.kind = 'standard';
status().textContent = tk('account.dashBg.imageRemoved');
renderDashBgControls();
});
document.getElementById('dashBgSaveBtn').addEventListener('click', async () => {
if (!isCurrentUserAdmin() || !dashBgEdit.loaded) return;
const style = cleanDashBgStyle(dashBgEdit.style);
if (style.kind === 'image' && !dashBgEdit.image) { status().textContent = tk('account.dashBg.pickFirst'); return; }
const payload = { style: style };
if (dashBgEdit.imageChanged) payload.image = dashBgEdit.image;
const btn = document.getElementById('dashBgSaveBtn');
btn.disabled = true;
status().textContent = tk(payload.image ? 'account.dashBg.uploading' : 'common.saving');
try {
const r = await postJson('/api/pinn/dashboard/background', payload);
dashBgEdit.imageChanged = false;
dashBgEdit.style = cleanDashBgStyle(r.style || style);

const cfg = readDashboardConfig();
const u = currentUser();
if (cfg && u && cfg.family === u.family) {
const withImage = dashBgEdit.style.kind === 'image' && !!dashBgEdit.image;
await dashBgImagePut(withImage ? dashBgEdit.image : '');
writeDashBgMeta({ family: cfg.family, revision: String(r.revision || ''), style: dashBgEdit.style, image: withImage });
}
status().textContent = tk('account.dashBg.saved');
} catch (err) {
status().textContent = /fetch|network|load failed/i.test(err.message || '')
? tk('account.dashBg.saveOffline')
: err.message;
}
btn.disabled = false;
renderDashBgControls();
});
})();
 
function openGuestModal() {
document.getElementById('guestNameInput').value = '';
document.getElementById('guestModalStatus').textContent = '';
document.getElementById('saveGuestModal').disabled = false;
document.getElementById('guestModal').classList.remove('hidden');
armModalSnapshot('guestModal');
setTimeout(() => document.getElementById('guestNameInput').focus(), 50);
}
function closeGuestModal() { document.getElementById('guestModal').classList.add('hidden'); }
async function saveGuestFromModal() {
const status = document.getElementById('guestModalStatus');
const btn = document.getElementById('saveGuestModal');
const name = document.getElementById('guestNameInput').value.replace(/\s+/g, ' ').trim();
status.textContent = '';
if (!name) { status.textContent = tk('account.guest.nameMissing'); return; }
btn.disabled = true;
try {
await postJson('/api/pinn/users/create-guest', { username: name });
closeGuestModal();
renderAccountSettings();
} catch (e) {
status.textContent = e.message;
} finally {
btn.disabled = false;
}
}

document.getElementById('openAddGuestBtn').addEventListener('click', () => {
if (typeof openSettingsCard === 'function') openSettingsCard('settingsProfilesNest');
setTimeout(openGuestModal, 450);
});
document.getElementById('cancelGuestModal').addEventListener('click', () => attemptCloseModal('guestModal', closeGuestModal));
document.getElementById('saveGuestModal').addEventListener('click', saveGuestFromModal);
document.getElementById('guestNameInput').addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveGuestFromModal(); }
});
wireModalOutsideClick('guestModal', closeGuestModal);

(window.PINN_PARTS = window.PINN_PARTS || []).push('dashboardaccount');

;
/* js/familyadmin.js */




let mainAdminFamilies = [];
function mainAdminStatus(elId, text, ok) {
const el = document.getElementById(elId);
el.textContent = text || '';
el.classList.toggle('hidden', !text);
el.classList.toggle('text-red-500', ok === false);
el.classList.toggle('text-pine', ok !== false);
}
async function loadMainAdminFamilies() {
const list = document.getElementById('mainAdminFamilyList');
try {
const res = await apiFetch('/api/pinn/families', { cache: 'no-store' });
const body = await res.json().catch(() => ({}));
if (!res.ok) throw new Error(body.error || tk('mainAdmin.fam.familiesCouldNotLoaded'));
mainAdminFamilies = body.families || [];
if (body.warning) mainAdminStatus('mainAdminListStatus', body.warning, false);
} catch (e) {
list.innerHTML = `<p class="text-xs text-red-500">${escapeHtml(e.message)}</p>`;
return;
}
if (!mainAdminFamilies.length) {
list.innerHTML = ('<p class="text-sm text-ink/50">' + tk('mainAdmin.fam.noFamilyCreatedYet') + '</p>');
return;
}
list.innerHTML = mainAdminFamilies.map(f => {
const admins = f.profiles.filter(p => p.role === 'admin').length;
const profiles = f.profiles.map(p => `
      <div class="flex items-center gap-2 py-1.5 border-t border-ink/5">
        <div class="flex-1 min-w-0">
          <p class="text-sm truncate">${escapeHtml(p.username)}${p.mustChangePassword ? (' <span class="text-xs text-mustard">' + tk('account.profiles.passwordPending') + '</span>') : ''}</p>
          ${p.role === 'admin' ? `<label class="flex items-center gap-1.5 text-[11px] text-ink/50 mt-0.5 cursor-pointer select-none"><input type="checkbox" class="ma-sys" data-id="${p.id}"${p.systemRights ? ' checked' : ''} /><span>${tk('mainAdmin.fam.mayInstallUpdatesRestore')}</span></label>` : ''}
        </div>
        <select class="ma-role shrink-0 rounded-lg border border-ink/15 px-2 py-1 text-xs bg-white" data-id="${p.id}">
          <option value="admin"${p.role === 'admin' ? ' selected' : ''}>${tk('common.admin')}</option>
          <option value="member"${p.role !== 'admin' ? ' selected' : ''}>${tk('common.member')}</option>
        </select>
        <button type="button" class="ma-dev shrink-0 px-2 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition" data-id="${p.id}" data-name="${escapeHtml(p.username)}" title="${escapeHtml(tk('devices.modalTitle'))}" aria-label="${escapeHtml(tk('devices.modalTitle'))}">📱</button>
        <button type="button" class="ma-reset shrink-0 px-2 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition" data-id="${p.id}" data-name="${escapeHtml(p.username)}">${tk('common.password')}</button>
        <button type="button" class="ma-del-user shrink-0 px-2 py-1 rounded-lg border border-ink/15 text-xs text-ink/50 hover:text-red-500 hover:border-red-500 transition" data-id="${p.id}" data-name="${escapeHtml(p.username)}">✕</button>
      </div>`).join('');
return `
      <div class="rounded-xl border border-ink/10 p-4 bg-white/60">
        <div class="flex items-start justify-between gap-2 mb-2">
          <div class="min-w-0">
            <p class="font-medium truncate">${escapeHtml(f.name)}</p>
            <p class="text-xs text-ink/40">${f.housing === 'shared_flat' ? tk('mainAdmin.flatshare') : tk('mainAdmin.family')} · ${escapeHtml(tk('mainAdmin.fam.profilesN', { n: f.profiles.length }))} · ${escapeHtml(tk('mainAdmin.fam.adminsN', { n: admins }))}${f.apple ? (' · <span class="text-pine">' + tk('mainAdmin.fam.appleCalendar') + '</span>') : ''}${f.google ? (' · <span class="text-pine">' + tk('mainAdmin.fam.googleCalendar') + '</span>') : ''}</p>
            ${admins ? '' : ('<p class="text-xs text-mustard mt-1">' + tk('mainAdmin.fam.familyHasNoAdmin') + '</p>')}
          </div>
          <button type="button" class="ma-rename shrink-0 px-2 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition" data-id="${f.id}" data-name="${escapeHtml(f.name)}">${tk('contract.rename')}</button>
        </div>
        <div class="mb-3">${profiles}</div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="ma-add-user px-3 py-1.5 rounded-lg bg-pine text-white text-xs hover:bg-pine/90 transition" data-id="${f.id}" data-name="${escapeHtml(f.name)}">${tk('mainAdmin.fam.profile')}</button>
          <button type="button" class="ma-export px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition" data-id="${f.id}" data-no-i18n>${escapeHtml(pinnExportText('short'))}</button>
          <button type="button" class="ma-del-family ml-auto px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-red-500 hover:border-red-500 transition" data-id="${f.id}" data-name="${escapeHtml(f.name)}">${tk('mainAdmin.fam.deleteFamily')}</button>
        </div>
      </div>`;
}).join('');
const run = async (url, payload, okText) => {
try {
await postJson(url, payload);
mainAdminStatus('mainAdminListStatus', okText, true);
} catch (e) {
mainAdminStatus('mainAdminListStatus', e.message, false);
}
loadMainAdminFamilies();
};
list.querySelectorAll('.ma-dev').forEach(el => el.addEventListener('click', () => openDevModal(el.dataset.id, el.dataset.name)));
list.querySelectorAll('.ma-export').forEach(el => el.addEventListener('click', () => openPinnExport(el.dataset.id)));
list.querySelectorAll('.ma-sys').forEach(el => el.addEventListener('change', () =>
run('/api/pinn/system/permissions', { id: el.dataset.id, on: el.checked }, el.checked ? tk('mainAdmin.fam.canNowInstallUpdates') : tk('mainAdmin.fam.permissionUpdatesRestoreRemoved'))));
list.querySelectorAll('.ma-role').forEach(el => el.addEventListener('change', () =>
run('/api/pinn/users/set-role', { id: el.dataset.id, role: el.value }, tk('mainAdmin.fam.roleChanged'))));
list.querySelectorAll('.ma-reset').forEach(el => el.addEventListener('click', () => {
const pwNew = prompt(tk('mainAdmin.fam.newStartPasswordMin', { name: el.dataset.name }));
if (pwNew) run('/api/pinn/users/reset-password', { id: el.dataset.id, password: pwNew }, tk('account.manage.resetDone'));
}));
list.querySelectorAll('.ma-del-user').forEach(el => el.addEventListener('click', () => {
if (!confirm(tk('mainAdmin.fam.reallyDeleteProfile', { name: el.dataset.name }))) return;
run('/api/pinn/users/delete', { id: el.dataset.id }, tk('account.manage.deleted'));
}));
list.querySelectorAll('.ma-rename').forEach(el => el.addEventListener('click', () => {
const name = prompt(tk('mainAdmin.fam.newNameFamily'), el.dataset.name);
if (name && name.trim() && name.trim() !== el.dataset.name) run('/api/pinn/families/rename', { id: el.dataset.id, name: name.trim() }, tk('mainAdmin.fam.familyRenamed'));
}));
list.querySelectorAll('.ma-add-user').forEach(el => el.addEventListener('click', () => {
const username = prompt(tk('mainAdmin.fam.nameNewProfile', { name: el.dataset.name }));
if (!username || !username.trim()) return;
const password = prompt(tk('mainAdmin.fam.startPasswordMin8'));
if (!password) return;
const role = confirm(tk('mainAdmin.fam.askAdmin')) ? 'admin' : 'member';
run('/api/pinn/users/create', { family: el.dataset.id, username: username.trim(), password, role: role }, tk('mainAdmin.fam.profileCreated'));
}));
list.querySelectorAll('.ma-del-family').forEach(el => el.addEventListener('click', () => {
const typed = prompt(tk('mainAdmin.fam.confirmDeleteFamily', { name: el.dataset.name }));
if (typed === null) return;
if (typed.trim().toLowerCase() !== el.dataset.name.toLowerCase()) { mainAdminStatus('mainAdminListStatus', tk('mainAdmin.fam.nameDoesntMatchNothing'), false); return; }
run('/api/pinn/families/delete', { id: el.dataset.id }, tk('mainAdmin.fam.familyDeleted'));
}));
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('familyadmin');

;
/* js/setupstart.js */




const PINN_SETUP_TEXTS = {
en: {
btn: '⚙︎ Setup',
open: 'The setup of pinn. is not finished yet. Without it, HTTPS, push notifications and the home screen app are missing.',
openHttps: 'The setup of pinn. is not finished yet. HTTPS is already working, the remaining steps are quickly done or skipped.',
resume: 'Continue setup',
restart: 'Saved settings only take effect after pinn. restarts.',
restartBtn: 'Apply now (short restart)',
restarting: 'pinn. is restarting …',
loginHint: 'New here? The initial setup starts after logging in as main admin.',
loginBtn: 'Log in as main admin',
loginMain: 'The first time, the password is “Admin” – then you set your own and the setup starts.',
loadError: 'The setup could not be loaded (pb_public/setupwizard.js missing?).',
},
fr: {
btn: '⚙︎ Configuration',
open: 'La configuration de pinn. n\'est pas encore terminée. Sans elle, HTTPS, les notifications push et l\'app sur l\'écran d\'accueil manquent.',
openHttps: 'La configuration de pinn. n\'est pas encore terminée. HTTPS fonctionne déjà, les étapes restantes sont vite faites ou passées.',
resume: 'Poursuivre la configuration',
restart: 'Les réglages enregistrés ne prennent effet qu\'après un redémarrage de pinn.',
restartBtn: 'Appliquer maintenant (court redémarrage)',
restarting: 'pinn. redémarre …',
loginHint: 'Nouveau ? La configuration initiale démarre après la connexion en tant qu\'administrateur principal.',
loginBtn: 'Se connecter en administrateur principal',
loginMain: 'La première fois, le mot de passe est « Admin » – vous en définissez ensuite un vôtre et la configuration démarre.',
loadError: 'La configuration n\'a pas pu être chargée (pb_public/setupwizard.js manquant ?).',
},
es: {
btn: '⚙︎ Configuración',
open: 'La configuración de pinn. aún no ha terminado. Sin ella faltan HTTPS, las notificaciones push y la app en la pantalla de inicio.',
openHttps: 'La configuración de pinn. aún no ha terminado. HTTPS ya funciona; los pasos restantes se hacen o se omiten rápido.',
resume: 'Continuar la configuración',
restart: 'Los ajustes guardados solo se aplican tras reiniciar pinn.',
restartBtn: 'Aplicar ahora (reinicio breve)',
restarting: 'pinn. se está reiniciando …',
loginHint: '¿Eres nuevo? La configuración inicial empieza al iniciar sesión como administrador principal.',
loginBtn: 'Iniciar sesión como administrador principal',
loginMain: 'La primera vez la contraseña es «Admin» – después eliges una propia y empieza la configuración.',
loadError: 'No se pudo cargar la configuración (¿falta pb_public/setupwizard.js?).',
},
it: {
btn: '⚙︎ Configurazione',
open: 'La configurazione di pinn. non è ancora terminata. Senza di essa mancano HTTPS, le notifiche push e l’app nella schermata Home.',
openHttps: 'La configurazione di pinn. non è ancora terminata. HTTPS funziona già, i passi restanti si fanno o si saltano in fretta.',
resume: 'Continua la configurazione',
restart: 'Le impostazioni salvate diventano attive solo dopo il riavvio di pinn.',
restartBtn: 'Applica ora (breve riavvio)',
restarting: 'pinn. si sta riavviando …',
loginHint: 'Sei nuovo? La configurazione iniziale parte dopo l’accesso come amministratore principale.',
loginBtn: 'Accedi come amministratore principale',
loginMain: 'La prima volta la password è «Admin»: poi ne imposti una tua e parte la configurazione.',
loadError: 'Impossibile caricare la configurazione (manca pb_public/setupwizard.js?).',
},
pt: {
btn: '⚙︎ Configuração',
open: 'A configuração do pinn. ainda não foi concluída. Sem ela, faltam HTTPS, notificações push e o app na tela de início.',
openHttps: 'A configuração do pinn. ainda não foi concluída. O HTTPS já funciona, e os passos restantes são rápidos de fazer ou pular.',
resume: 'Continuar a configuração',
restart: 'As configurações salvas só passam a valer depois que o pinn. reiniciar.',
restartBtn: 'Aplicar agora (reinício rápido)',
restarting: 'O pinn. está reiniciando …',
loginHint: 'É novo por aqui? A configuração inicial começa ao entrar como administrador principal.',
loginBtn: 'Entrar como administrador principal',
loginMain: 'Na primeira vez a senha é “Admin” – depois você define a sua e a configuração começa.',
loadError: 'Não foi possível carregar a configuração (falta pb_public/setupwizard.js?).',
},
zh: {
btn: '⚙︎ 设置向导',
open: 'pinn. 的设置尚未完成。没有它，就缺少 HTTPS、推送通知和主屏幕上的应用。',
openHttps: 'pinn. 的设置尚未完成。HTTPS 已经可用，剩下的步骤很快就能完成或跳过。',
resume: '继续设置',
restart: '保存的设置要在 pinn. 重启后才会生效。',
restartBtn: '立即应用（短暂重启）',
restarting: 'pinn. 正在重启 …',
loginHint: '第一次使用？以主管理员身份登录后，初始设置就会开始。',
loginBtn: '以主管理员身份登录',
loginMain: '首次登录时密码是“Admin”——之后你设置自己的密码，设置向导随即开始。',
loadError: '无法加载设置向导（缺少 pb_public/setupwizard.js？）。',
},
ja: {
btn: '⚙︎ 初期設定',
open: 'pinn. の初期設定はまだ完了していません。完了しないと、HTTPS、プッシュ通知、ホーム画面のアプリが使えません。',
openHttps: 'pinn. の初期設定はまだ完了していません。HTTPS はすでに使えます。残りのステップはすぐに終わるか、スキップできます。',
resume: '初期設定を続ける',
restart: '保存した設定は pinn. の再起動後に反映されます。',
restartBtn: '今すぐ反映（短い再起動）',
restarting: 'pinn. を再起動中 …',
loginHint: 'はじめての方へ：メイン管理者としてログインすると初期設定が始まります。',
loginBtn: 'メイン管理者としてログイン',
loginMain: '初回のパスワードは「Admin」です。そのあと自分のパスワードを設定すると、初期設定が始まります。',
loadError: '初期設定を読み込めませんでした（pb_public/setupwizard.js がありませんか？）。',
},
ko: {
btn: '⚙︎ 초기 설정',
open: 'pinn. 초기 설정이 아직 끝나지 않았어요. 설정하지 않으면 HTTPS, 푸시 알림, 홈 화면 앱을 쓸 수 없어요.',
openHttps: 'pinn. 초기 설정이 아직 끝나지 않았어요. HTTPS는 이미 작동하고, 남은 단계는 금방 끝내거나 건너뛸 수 있어요.',
resume: '초기 설정 계속하기',
restart: '저장한 설정은 pinn.을 다시 시작한 뒤에 적용돼요.',
restartBtn: '지금 적용(잠깐 다시 시작)',
restarting: 'pinn.을 다시 시작하는 중 …',
loginHint: '처음이신가요? 메인 관리자로 로그인하면 초기 설정이 시작돼요.',
loginBtn: '메인 관리자로 로그인',
loginMain: '처음에는 비밀번호가 “Admin”이에요 – 그다음 내 비밀번호를 정하면 초기 설정이 시작돼요.',
loadError: '초기 설정을 불러올 수 없어요(pb_public/setupwizard.js가 없나요?).',
},

ru: {
btn: '⚙︎ Настройка',
open: 'Настройка pinn. ещё не завершена. Без неё не будут работать HTTPS, push-уведомления и приложение на главном экране.',
openHttps: 'Настройка pinn. ещё не завершена. HTTPS уже работает, остальные шаги можно быстро выполнить или пропустить.',
resume: 'Продолжить настройку',
restart: 'Сохранённые настройки вступят в силу только после перезапуска pinn.',
restartBtn: 'Применить сейчас (короткий перезапуск)',
restarting: 'pinn. перезапускается …',
loginHint: 'Впервые здесь? Первоначальная настройка начнётся после входа главного администратора.',
loginBtn: 'Войти как главный администратор',
loginMain: 'В первый раз пароль – «Admin», затем вы зададите свой, и начнётся настройка.',
loadError: 'Не удалось загрузить настройку (нет pb_public/setupwizard.js?).',
},

nl: {
btn: '⚙︎ Installatie',
open: 'De installatie van pinn. is nog niet afgerond. Zonder installatie ontbreken HTTPS, pushmeldingen en de app op het beginscherm.',
openHttps: 'De installatie van pinn. is nog niet afgerond. HTTPS werkt al, de overige stappen zijn snel gedaan of overgeslagen.',
resume: 'Installatie voortzetten',
restart: 'Opgeslagen instellingen gaan pas in nadat pinn. opnieuw is opgestart.',
restartBtn: 'Nu toepassen (korte herstart)',
restarting: 'pinn. start opnieuw op …',
loginHint: 'Nieuw hier? De eerste installatie start nadat je als hoofdbeheerder bent ingelogd.',
loginBtn: 'Inloggen als hoofdbeheerder',
loginMain: 'De eerste keer is het wachtwoord “Admin” – daarna stel je je eigen wachtwoord in en begint de installatie.',
loadError: 'De installatie kon niet worden geladen (ontbreekt pb_public/setupwizard.js?).',
},


pl: {
btn: '⚙︎ Konfiguracja',
open: 'Konfiguracja pinn. nie jest jeszcze zakończona. Bez niej nie działają HTTPS, powiadomienia push ani aplikacja na ekranie głównym.',
openHttps: 'Konfiguracja pinn. nie jest jeszcze zakończona. HTTPS już działa, pozostałe kroki można szybko wykonać lub pominąć.',
resume: 'Kontynuuj konfigurację',
restart: 'Zapisane ustawienia zaczną obowiązywać dopiero po ponownym uruchomieniu pinn.',
restartBtn: 'Zastosuj teraz (krótki restart)',
restarting: 'pinn. uruchamia się ponownie …',
loginHint: 'Jesteś tu nowy? Pierwsza konfiguracja rozpocznie się po zalogowaniu jako główny administrator.',
loginBtn: 'Zaloguj się jako główny administrator',
loginMain: 'Za pierwszym razem hasło to „Admin” – potem ustawisz własne i rozpocznie się konfiguracja.',
loadError: 'Nie udało się wczytać konfiguracji (brakuje pb_public/setupwizard.js?).',
},
cs: {
btn: '⚙︎ Nastavení',
open: 'Nastavení pinn. ještě nebylo dokončeno. Bez něj nefungují HTTPS, push oznámení a aplikace na ploše.',
openHttps: 'Nastavení pinn. ještě nebylo dokončeno. HTTPS už funguje, zbývající kroky rychle dokončíš nebo přeskočíš.',
resume: 'Pokračovat v nastavení',
restart: 'Uložená nastavení se projeví až po restartu pinn.',
restartBtn: 'Použít nyní (krátký restart)',
restarting: 'pinn. se restartuje …',
loginHint: 'Jsi tu poprvé? První nastavení začne po přihlášení jako hlavní správce.',
loginBtn: 'Přihlásit se jako hlavní správce',
loginMain: 'Poprvé je heslo „Admin“ – pak si nastavíš vlastní a nastavení začne.',
loadError: 'Nastavení se nepodařilo načíst (chybí pb_public/setupwizard.js?).',
},

da: {
btn: '⚙︎ Opsætning',
open: 'Opsætningen af pinn. er ikke færdig endnu. Uden den virker HTTPS, push-beskeder og appen på hjemmeskærmen ikke.',
openHttps: 'Opsætningen af pinn. er ikke færdig endnu. HTTPS virker allerede, og de resterende trin er hurtigt klaret eller sprunget over.',
resume: 'Fortsæt opsætningen',
restart: 'De gemte indstillinger træder først i kraft efter en genstart af pinn.',
restartBtn: 'Anvend nu (kort genstart)',
restarting: 'pinn. genstarter …',
loginHint: 'Ny her? Den første opsætning starter, når du logger ind som hovedadministrator.',
loginBtn: 'Log ind som hovedadministrator',
loginMain: 'Første gang er adgangskoden »Admin« – derefter vælger du din egen, og opsætningen starter.',
loadError: 'Opsætningen kunne ikke indlæses (mangler pb_public/setupwizard.js?).',
},

nb: {
btn: '⚙︎ Oppsett',
open: 'Oppsettet av pinn. er ikke ferdig ennå. Uten det fungerer ikke HTTPS, push-varsler og appen på hjemmeskjermen.',
openHttps: 'Oppsettet av pinn. er ikke ferdig ennå. HTTPS virker allerede, og trinnene som gjenstår er raskt gjort eller hoppet over.',
resume: 'Fortsett oppsettet',
restart: 'De lagrede innstillingene trer først i kraft etter en omstart av pinn.',
restartBtn: 'Ta i bruk nå (kort omstart)',
restarting: 'pinn. starter på nytt …',
loginHint: 'Ny her? Det første oppsettet starter når du logger inn som hovedadministrator.',
loginBtn: 'Logg inn som hovedadministrator',
loginMain: 'Første gang er passordet «Admin» – deretter velger du ditt eget, og oppsettet starter.',
loadError: 'Oppsettet kunne ikke lastes (mangler pb_public/setupwizard.js?).',
},


uk: {
btn: '⚙︎ Конфігурація',
open: 'Конфігурацію pinn. ще не завершено. Без неї не працюють HTTPS, push-сповіщення та застосунок на головному екрані.',
openHttps: 'Конфігурацію pinn. ще не завершено. HTTPS уже працює, решту кроків можна швидко виконати або пропустити.',
resume: 'Продовжити конфігурацію',
restart: 'Збережені налаштування набудуть чинності лише після перезапуску pinn.',
restartBtn: 'Застосувати зараз (короткий перезапуск)',
restarting: 'pinn. перезапускається …',
loginHint: 'Ти тут уперше? Початкова конфігурація розпочнеться після входу як головний адміністратор.',
loginBtn: 'Увійти як головний адміністратор',
loginMain: 'Вперше пароль – «Admin», потім ти встановиш власний, і розпочнеться конфігурація.',
loadError: 'Не вдалося завантажити конфігурацію (бракує pb_public/setupwizard.js?).',
},
};
function pinnSetupText(key) {
const l = (window.PINN_I18N && window.PINN_I18N.current) || 'en';
const d = PINN_SETUP_TEXTS[l] || PINN_SETUP_TEXTS.en;
return d[key] || PINN_SETUP_TEXTS.en[key] || key;
}
let pinnSetupLoading = null;
function loadPinnSetupScript() {
if (window.PinnSetup) return Promise.resolve(window.PinnSetup);
if (pinnSetupLoading) return pinnSetupLoading;
pinnSetupLoading = new Promise((resolve, reject) => {
const s = document.createElement('script');
s.src = 'setupwizard.js?v=' + APP_VERSION;
s.onload = () => (window.PinnSetup ? resolve(window.PinnSetup) : reject(new Error('PinnSetup missing')));
s.onerror = () => { pinnSetupLoading = null; s.remove(); reject(new Error('setupwizard.js missing')); };
document.head.appendChild(s);
});
return pinnSetupLoading;
}
async function openPinnSetup() {
try {
const ps = await loadPinnSetupScript();
ps.open({ apiFetch, onClose: () => { refreshMainAdminSetupBanner(false); loadMainAdminFamilies(); } });
} catch (e) {
alert(pinnSetupText('loadError'));
}
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('setupstart');

;
/* js/export.js */




const PINN_EXPORT_TEXTS = {
de: { btn: '\ud83d\udce6 {F} exportieren', short: '\ud83d\udce6 Export', text: 'Alle Daten {Fd} als ZIP-Datei \u2013 mit Dokumenten, Belegen und Bildern. Zum Beispiel f\u00fcr den Umzug auf ein anderes NAS oder als eigene Sicherung.', loadError: 'Der Export konnte nicht geladen werden (pb_public/dataexport.js fehlt?).', F: 'Familie', FW: 'WG', Fd: 'der Familie', FWd: 'der WG' },
en: { btn: '📦 Export {F}', short: '📦 Export', text: 'All data {Fd} as a ZIP file – including documents, receipts and pictures. For example to move to another NAS or as your own backup.', loadError: 'The export could not be loaded (pb_public/dataexport.js missing?).', F: 'family', FW: 'flatshare', Fd: 'of your family', FWd: 'of your flatshare' },
fr: { btn: '📦 Exporter la {F}', short: '📦 Export', text: 'Toutes les données {Fd} dans un fichier ZIP – avec documents, justificatifs et images. Par exemple pour déménager sur un autre NAS ou comme sauvegarde personnelle.', loadError: 'L\'export n\'a pas pu être chargé (pb_public/dataexport.js manquant ?).', F: 'famille', FW: 'colocation', Fd: 'de la famille', FWd: 'de la colocation' },
es: { btn: '📦 Exportar {F}', short: '📦 Exportar', text: 'Todos los datos {Fd} en un archivo ZIP – con documentos, recibos e imágenes. Por ejemplo para mudarse a otro NAS o como copia de seguridad propia.', loadError: 'No se pudo cargar la exportación (¿falta pb_public/dataexport.js?).', F: 'familia', FW: 'piso compartido', Fd: 'de la familia', FWd: 'del piso compartido' },
it: { btn: '📦 Esporta {F}', short: '📦 Esporta', text: 'Tutti i dati {Fd} in un file ZIP, con documenti, ricevute e immagini. Ad esempio per passare a un altro NAS o come backup personale.', loadError: 'Impossibile caricare l’esportazione (manca pb_public/dataexport.js?).', F: 'famiglia', FW: 'casa condivisa', Fd: 'della famiglia', FWd: 'della casa condivisa' },
pt: { btn: '📦 Exportar {F}', short: '📦 Exportar', text: 'Todos os dados {Fd} em um arquivo ZIP – com documentos, comprovantes e imagens. Por exemplo, para mudar para outro NAS ou como backup próprio.', loadError: 'Não foi possível carregar a exportação (falta pb_public/dataexport.js?).', F: 'família', FW: 'casa compartilhada', Fd: 'da família', FWd: 'da casa compartilhada' },
zh: { btn: '📦 导出{F}', short: '📦 导出', text: '将{Fd}的全部数据导出为一个 ZIP 文件——包含文档、凭证和图片。例如用于迁移到另一台 NAS，或作为你自己的备份。', loadError: '无法加载导出功能（缺少 pb_public/dataexport.js？）。', F: '家庭', FW: '合租', Fd: '你的家庭', FWd: '你的合租' },
ja: { btn: '📦 {F}をエクスポート', short: '📦 エクスポート', text: '{Fd}のすべてのデータを1つの ZIP ファイルに。書類、領収書、画像も含みます。別の NAS への引っ越しや、自分用のバックアップなどに。', loadError: 'エクスポートを読み込めませんでした（pb_public/dataexport.js がありませんか？）。', F: '家族', FW: 'ルームシェア', Fd: '家族', FWd: 'ルームシェア' },
ko: { btn: '📦 {F} 내보내기', short: '📦 내보내기', text: '{Fd}의 모든 데이터를 ZIP 파일 하나로 – 문서, 영수증, 사진까지 포함해요. 다른 NAS로 옮기거나 개인 백업용으로 쓸 수 있어요.', loadError: '내보내기를 불러올 수 없어요(pb_public/dataexport.js가 없나요?).', F: '가족', FW: '셰어하우스', Fd: '가족', FWd: '셰어하우스' },

ru: { btn: '📦 Экспортировать {F}', short: '📦 Экспорт', text: 'Все данные {Fd} одним ZIP-файлом – вместе с документами, чеками и изображениями. Например, для переезда на другой NAS или как собственная резервная копия.', loadError: 'Не удалось загрузить экспорт (нет pb_public/dataexport.js?).', F: 'семью', FW: 'квартиру', Fd: 'вашей семьи', FWd: 'вашей квартиры' },

nl: { btn: '📦 {F} exporteren', short: '📦 Export', text: 'Alle gegevens {Fd} als ZIP-bestand – inclusief documenten, bonnetjes en afbeeldingen. Bijvoorbeeld voor de verhuizing naar een andere NAS of als eigen back-up.', loadError: 'De export kon niet worden geladen (ontbreekt pb_public/dataexport.js?).', F: 'gezin', FW: 'woongroep', Fd: 'van je gezin', FWd: 'van je woongroep' },

tr: { btn: '\ud83d\udce6 D\u0131\u015fa aktar: {F}', short: '\ud83d\udce6 D\u0131\u015fa aktar', text: 'ZIP dosyas\u0131 olarak {Fd} t\u00fcm verileri \u2013 belgeler, fi\u015fler ve resimler dahil. \u00d6rne\u011fin ba\u015fka bir NAS\'a ta\u015f\u0131nmak veya kendi yede\u011fin i\u00e7in.', loadError: 'D\u0131\u015fa aktar\u0131m y\u00fcklenemedi (pb_public/dataexport.js eksik mi?).', F: 'aile', FW: 'ortak ev', Fd: 'ailenin', FWd: 'ortak evin' },

pl: { btn: '📦 Eksport: {F}', short: '📦 Eksport', text: 'Wszystkie dane {Fd} jako plik ZIP – razem z dokumentami, paragonami i obrazami. Na przykład do przeniesienia na inny NAS albo jako własna kopia zapasowa.', loadError: 'Nie udało się wczytać eksportu (brakuje pb_public/dataexport.js?).', F: 'rodzina', FW: 'wspólne mieszkanie', Fd: 'rodziny', FWd: 'wspólnego mieszkania' },

uk: { btn: '📦 Експорт: {F}', short: '📦 Експорт', text: 'Усі дані {Fd} як файл ZIP – разом із документами, чеками та зображеннями. Наприклад, щоб перенести на інший NAS або як власну резервну копію.', loadError: 'Не вдалося завантажити експорт (бракує pb_public/dataexport.js?).', F: 'сім’я', FW: 'спільна квартира', Fd: 'сім’ї', FWd: 'спільної квартири' },
cs: { btn: '📦 Export: {F}', short: '📦 Export', text: 'Všechna data {Fd} jako soubor ZIP – včetně dokumentů, účtenek a obrázků. Například pro přechod na jiný NAS nebo jako vlastní záloha.', loadError: 'Export se nepodařilo načíst (chybí pb_public/dataexport.js?).', F: 'rodina', FW: 'společná domácnost', Fd: 'rodiny', FWd: 'společné domácnosti' },

sv: { btn: '\ud83d\udce6 Export: {F}', short: '\ud83d\udce6 Export', text: 'Alla data f\u00f6r {Fd} som en ZIP-fil \u2013 inklusive dokument, kvitton och bilder. Till exempel f\u00f6r att flytta till en annan NAS eller som egen s\u00e4kerhetskopia.', loadError: 'Exporten kunde inte laddas (pb_public/dataexport.js saknas?).', F: 'familj', FW: 'hush\u00e5ll', Fd: 'familjen', FWd: 'hush\u00e5llet' },

da: { btn: '📦 Eksport: {F}', short: '📦 Eksport', text: 'Alle data for {Fd} som en ZIP-fil – inklusive dokumenter, kvitteringer og billeder. For eksempel til flytning til en anden NAS eller som egen sikkerhedskopi.', loadError: 'Eksporten kunne ikke indlæses (mangler pb_public/dataexport.js?).', F: 'familie', FW: 'husstand', Fd: 'familien', FWd: 'husstanden' },

nb: { btn: '📦 Eksporter: {F}', short: '📦 Eksporter', text: 'Alle data for {Fd} som en ZIP-fil – inkludert dokumenter, kvitteringer og bilder. For eksempel for flytting til en annen NAS eller som egen sikkerhetskopi.', loadError: 'Eksporten kunne ikke lastes (mangler pb_public/dataexport.js?).', F: 'familie', FW: 'husstand', Fd: 'familien', FWd: 'husstanden' },

fi: { btn: '\ud83d\udce6 Vie: {F}', short: '\ud83d\udce6 Vie', text: 'Kaikki {Fd} tiedot ZIP-tiedostona \u2013 my\u00f6s asiakirjat, kuitit ja kuvat. Esimerkiksi siirtoa varten toiselle NAS-laitteelle tai omana varmuuskopiona.', loadError: 'Vienti\u00e4 ei voitu ladata (puuttuuko pb_public/dataexport.js?).', F: 'perhe', FW: 'kotitalous', Fd: 'perheesi', FWd: 'kotitaloutesi' },

hu: { btn: '\ud83d\udce6 {F} export\u00e1l\u00e1sa', short: '\ud83d\udce6 Export\u00e1l\u00e1s', text: 'A(z) {Fd} \u00f6sszes adata ZIP-f\u00e1jlk\u00e9nt \u2013 a dokumentumokat, blokkokat \u00e9s k\u00e9peket is bele\u00e9rtve. P\u00e9ld\u00e1ul m\u00e1sik NAS-ra k\u00f6lt\u00f6z\u00e9shez vagy saj\u00e1t biztons\u00e1gi ment\u00e9sk\u00e9nt.', loadError: 'Az exportot nem siker\u00fclt bet\u00f6lteni (hi\u00e1nyzik a pb_public/dataexport.js?).', F: 'csal\u00e1d', FW: 'h\u00e1ztart\u00e1s', Fd: 'csal\u00e1dod', FWd: 'h\u00e1ztart\u00e1sod' },
};
function pinnExportText(key) {
const l = (window.PINN_I18N && window.PINN_I18N.current) || 'en';
const d = PINN_EXPORT_TEXTS[l] || PINN_EXPORT_TEXTS.en;
const wg = typeof householdType !== 'undefined' && householdType === 'shared_flat';
return String(d[key] || PINN_EXPORT_TEXTS.en[key] || key)
.replace(/\{Fd\}/g, wg ? d.FWd : d.Fd).replace(/\{F\}/g, wg ? d.FW : d.F);
}
let pinnExportLoading = null;
function loadPinnExportScript() {
if (window.PinnExport) return Promise.resolve(window.PinnExport);
if (pinnExportLoading) return pinnExportLoading;
pinnExportLoading = new Promise((resolve, reject) => {
const s = document.createElement('script');
s.src = 'dataexport.js?v=' + APP_VERSION;
s.onload = () => (window.PinnExport ? resolve(window.PinnExport) : reject(new Error('PinnExport missing')));
s.onerror = () => { pinnExportLoading = null; s.remove(); reject(new Error('dataexport.js missing')); };
document.head.appendChild(s);
});
return pinnExportLoading;
}
async function openPinnExport(familyId) {
try {
const px = await loadPinnExportScript();
px.open({ apiFetch, family: familyId || '', wg: typeof householdType !== 'undefined' && householdType === 'shared_flat' });
} catch (e) {
alert(pinnExportText('loadError'));
}
}

function exportRefreshSub() {
const sub = document.getElementById('dataExportSub');
if (!sub) return;
const show = (isCurrentUserAdmin() || isCurrentUserMainAdmin()) && !isCurrentUserGuest()
&& !(typeof childLockActive === 'function' && childLockActive());
sub.classList.toggle('hidden', !show);
if (!show) return;
document.getElementById('dataExportText').textContent = pinnExportText('text');
const b = document.getElementById('dataExportBtn');
b.textContent = pinnExportText('btn');
b.onclick = () => openPinnExport('');
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('export');
