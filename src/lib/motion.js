// Single entry point for GSAP. Import gsap / ScrollTrigger from here so the
// plugin is registered exactly once and the project defaults apply everywhere.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

const FLAG = '__innovigilMotionRegistered';

if (!gsap[FLAG]) {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  gsap.defaults({ ease: 'expo.out', duration: 0.9 });
  gsap[FLAG] = true;
}

export { gsap, ScrollTrigger, useGSAP };
