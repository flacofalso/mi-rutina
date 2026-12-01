// Service worker de la variante "esmeralda": reutiliza el de la raíz.
self.VARIANTE = 'esmeralda';
self.BASE = '../';
self.EXTRA = [
  './',
  'index.html',
  'manifest.webmanifest',
  'tema.css',
  'fonts/fonts.css',
  'fonts/cormorant-garamond.woff2',
  'fonts/cormorant-garamond-italic.woff2',
  'fonts/manrope.woff2',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
];
importScripts('../sw.js');
