import Phaser from 'phaser';

// Shared event bus -- NOT game.events. Use this for custom cross-scene communication.
export const EventBus = new Phaser.Events.EventEmitter();
