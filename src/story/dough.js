// كل القياسات في إحداثيات صورة المطبخ 1350×760. يستعمل العجين والخطّاف
// السطح نفسه كي يختفي المعدن داخل الطيّة في الموضع الذي تنضغط فيه فعلاً.
export const doughGLSL = `
float bowlRim(float x){
  float u=x-421.;
  return 266.7+.097*u-.00052*u*u;
}
float bell(float x,float width){
  float a=x/width;
  return exp(-a*a);
}
float doughTop(float x){
  return 255.-12.*smoothstep(326.,366.,x)-14.*smoothstep(368.,403.,x)
             -12.*smoothstep(400.,420.,x)+15.*smoothstep(454.,493.,x)
             +13.*smoothstep(487.,518.,x)+28.*smoothstep(516.,535.,x);
}
// إسقاط الجزء المنحني من الذراع عند ارتفاع كل نقطة على سطح العجين.
float reach(float y,vec4 turn) {
  float h=y-247.-79.*dot(turn.xy,vec2(.078,.124));
  return 74.-.69*h-.0038*h*h;
}
vec2 doughUV(vec2 p,vec4 turn) {
  float rim=bowlRim(p.x);
  float mask=smoothstep(202.,217.,p.y)*(1.-smoothstep(100.,153.,abs(p.x-431.)));
  float dx=p.x-421.-turn.x*reach(p.y,turn);
  float press=bell(dx,22.);
  // zw تتأخران عن الذراع. أمامه ترتفع طيّة، وخلفه يسترخي العجين.
  float pull=turn.z*(19.+.19*(p.y-240.))-turn.w*6.;
  float slide=(pull-(8.*turn.y+.23*dx)*press)*smoothstep(0.,27.,rim-p.y);
  float fold=bell(dx+30.*turn.y,32.);
  float rise=(9.+3.*turn.y)*press-(5.+2.*turn.y)*fold
            -7.*turn.w*bell(p.x-433.-23.*turn.z,64.)-3.*turn.z*(p.x-427.)/86.;
  float lift=1.-smoothstep(rim-26.,rim,p.y);
  vec2 q=p-mask*vec2(slide,rise*lift);
  q.y+=(bowlRim(q.x)-rim)*(1.-lift);
  return q;
}
// الامتداد المرئي يزداد عند مرور الذراع في المقدّمة. يرتفع العجين قليلاً حول جانبي الأنبوب.
float clearance(vec2 p,vec2 q,float dx,float z){
  float rim=bowlRim(p.x)-p.y;
  float along=.06+.76*smoothstep(-88.,90.,z);
  float d=mix(doughTop(q.x)-q.y,rim,along);
  d+=.4-3.8*smoothstep(6.,16.,abs(dx))+.85*sin(q.x*.32+q.y*.11);
  return min(d,rim-1.);
}
`;
