import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";

export const game = new Phaser.Game({
  type: Phaser.AUTO,

  backgroundColor: "#000000",

  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },

  scene: [BootScene],
});
