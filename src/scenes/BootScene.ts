import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  create() {
    console.log("BootScene cargada");

    this.add.rectangle(200, 200, 200, 200, 0xff0000);
  }
}
