// Solo se carga el motor elegido. Los enlaces de la versión entregada siguen funcionando.
if (new URLSearchParams(location.search).get('render') === 'three') {
  void import('./render3d/start');
} else {
  void import('./main');
}
