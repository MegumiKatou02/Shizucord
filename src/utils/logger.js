export class Logger {
  static DEBUG = false;

  static setDebug(enabled) {
    this.DEBUG = enabled;
  }

  static formatMessage(message, type) {
    return `[Shizucord][${type}] ${message}`;
  }

  static info(message) {
    console.log(this.formatMessage(message, 'INFO'));
  }

  static success(message) {
    console.log('%c' + this.formatMessage(message, 'SUCCESS'), 'color: #3ba55c');
  }

  static warn(message) {
    console.warn(this.formatMessage(message, 'WARN'));
  }

  static error(message, error = null) {
    console.error(this.formatMessage(message, 'ERROR'));
    if (error && this.DEBUG) {
      console.error(error);
    }
  }

  static debug(message, data = null) {
    if (this.DEBUG) {
      console.log(this.formatMessage(message, 'DEBUG'));
      if (data) {
        console.log(data);
      }
    }
  }

  static group(label) {
    console.group(this.formatMessage(label, 'GROUP'));
  }

  static groupEnd() {
    console.groupEnd();
  }

  static table(data, columns = null) {
    if (this.DEBUG) {
      console.log(this.formatMessage('Table Data:', 'DEBUG'));
      if (columns) {
        console.table(data, columns);
      } else {
        console.table(data);
      }
    }
  }

  static time(label) {
    if (this.DEBUG) {
      console.time(this.formatMessage(label, 'TIME'));
    }
  }

  static timeEnd(label) {
    if (this.DEBUG) {
      console.timeEnd(this.formatMessage(label, 'TIME'));
    }
  }

  static assert(condition, message) {
    console.assert(condition, this.formatMessage(message, 'ASSERT'));
  }

  static track(eventName, data = {}) {
    this.debug(`Event: ${eventName}`, data);
  }
} 