(function e(t,n,r){function s(o,u){if(!n[o]){if(!t[o]){var a=typeof require=="function"&&require;if(!u&&a)return a(o,!0);if(i)return i(o,!0);var f=new Error("Cannot find module '"+o+"'");throw f.code="MODULE_NOT_FOUND",f}var l=n[o]={exports:{}};t[o][0].call(l.exports,function(e){var n=t[o][1][e];return s(n?n:e)},l,l.exports,e,t,n,r)}return n[o].exports}var i=typeof require=="function"&&require;for(var o=0;o<r.length;o++)s(r[o]);return s})({1:[function(require,module,exports){
'use strict';

var has = Object.prototype.hasOwnProperty;

//
// We store our EE objects in a plain object whose properties are event names.
// If `Object.create(null)` is not supported we prefix the event names with a
// `~` to make sure that the built-in object properties are not overridden or
// used as an attack vector.
// We also assume that `Object.create(null)` is available when the event name
// is an ES6 Symbol.
//
var prefix = typeof Object.create !== 'function' ? '~' : false;

/**
 * Representation of a single EventEmitter function.
 *
 * @param {Function} fn Event handler to be called.
 * @param {Mixed} context Context for function execution.
 * @param {Boolean} [once=false] Only emit once
 * @api private
 */
function EE(fn, context, once) {
  this.fn = fn;
  this.context = context;
  this.once = once || false;
}

/**
 * Minimal EventEmitter interface that is molded against the Node.js
 * EventEmitter interface.
 *
 * @constructor
 * @api public
 */
function EventEmitter() { /* Nothing to set */ }

/**
 * Hold the assigned EventEmitters by name.
 *
 * @type {Object}
 * @private
 */
EventEmitter.prototype._events = undefined;

/**
 * Return an array listing the events for which the emitter has registered
 * listeners.
 *
 * @returns {Array}
 * @api public
 */
EventEmitter.prototype.eventNames = function eventNames() {
  var events = this._events
    , names = []
    , name;

  if (!events) return names;

  for (name in events) {
    if (has.call(events, name)) names.push(prefix ? name.slice(1) : name);
  }

  if (Object.getOwnPropertySymbols) {
    return names.concat(Object.getOwnPropertySymbols(events));
  }

  return names;
};

/**
 * Return a list of assigned event listeners.
 *
 * @param {String} event The events that should be listed.
 * @param {Boolean} exists We only need to know if there are listeners.
 * @returns {Array|Boolean}
 * @api public
 */
EventEmitter.prototype.listeners = function listeners(event, exists) {
  var evt = prefix ? prefix + event : event
    , available = this._events && this._events[evt];

  if (exists) return !!available;
  if (!available) return [];
  if (available.fn) return [available.fn];

  for (var i = 0, l = available.length, ee = new Array(l); i < l; i++) {
    ee[i] = available[i].fn;
  }

  return ee;
};

/**
 * Emit an event to all registered event listeners.
 *
 * @param {String} event The name of the event.
 * @returns {Boolean} Indication if we've emitted an event.
 * @api public
 */
EventEmitter.prototype.emit = function emit(event, a1, a2, a3, a4, a5) {
  var evt = prefix ? prefix + event : event;

  if (!this._events || !this._events[evt]) return false;

  var listeners = this._events[evt]
    , len = arguments.length
    , args
    , i;

  if ('function' === typeof listeners.fn) {
    if (listeners.once) this.removeListener(event, listeners.fn, undefined, true);

    switch (len) {
      case 1: return listeners.fn.call(listeners.context), true;
      case 2: return listeners.fn.call(listeners.context, a1), true;
      case 3: return listeners.fn.call(listeners.context, a1, a2), true;
      case 4: return listeners.fn.call(listeners.context, a1, a2, a3), true;
      case 5: return listeners.fn.call(listeners.context, a1, a2, a3, a4), true;
      case 6: return listeners.fn.call(listeners.context, a1, a2, a3, a4, a5), true;
    }

    for (i = 1, args = new Array(len -1); i < len; i++) {
      args[i - 1] = arguments[i];
    }

    listeners.fn.apply(listeners.context, args);
  } else {
    var length = listeners.length
      , j;

    for (i = 0; i < length; i++) {
      if (listeners[i].once) this.removeListener(event, listeners[i].fn, undefined, true);

      switch (len) {
        case 1: listeners[i].fn.call(listeners[i].context); break;
        case 2: listeners[i].fn.call(listeners[i].context, a1); break;
        case 3: listeners[i].fn.call(listeners[i].context, a1, a2); break;
        default:
          if (!args) for (j = 1, args = new Array(len -1); j < len; j++) {
            args[j - 1] = arguments[j];
          }

          listeners[i].fn.apply(listeners[i].context, args);
      }
    }
  }

  return true;
};

/**
 * Register a new EventListener for the given event.
 *
 * @param {String} event Name of the event.
 * @param {Function} fn Callback function.
 * @param {Mixed} [context=this] The context of the function.
 * @api public
 */
EventEmitter.prototype.on = function on(event, fn, context) {
  var listener = new EE(fn, context || this)
    , evt = prefix ? prefix + event : event;

  if (!this._events) this._events = prefix ? {} : Object.create(null);
  if (!this._events[evt]) this._events[evt] = listener;
  else {
    if (!this._events[evt].fn) this._events[evt].push(listener);
    else this._events[evt] = [
      this._events[evt], listener
    ];
  }

  return this;
};

/**
 * Add an EventListener that's only called once.
 *
 * @param {String} event Name of the event.
 * @param {Function} fn Callback function.
 * @param {Mixed} [context=this] The context of the function.
 * @api public
 */
EventEmitter.prototype.once = function once(event, fn, context) {
  var listener = new EE(fn, context || this, true)
    , evt = prefix ? prefix + event : event;

  if (!this._events) this._events = prefix ? {} : Object.create(null);
  if (!this._events[evt]) this._events[evt] = listener;
  else {
    if (!this._events[evt].fn) this._events[evt].push(listener);
    else this._events[evt] = [
      this._events[evt], listener
    ];
  }

  return this;
};

/**
 * Remove event listeners.
 *
 * @param {String} event The event we want to remove.
 * @param {Function} fn The listener that we need to find.
 * @param {Mixed} context Only remove listeners matching this context.
 * @param {Boolean} once Only remove once listeners.
 * @api public
 */
EventEmitter.prototype.removeListener = function removeListener(event, fn, context, once) {
  var evt = prefix ? prefix + event : event;

  if (!this._events || !this._events[evt]) return this;

  var listeners = this._events[evt]
    , events = [];

  if (fn) {
    if (listeners.fn) {
      if (
           listeners.fn !== fn
        || (once && !listeners.once)
        || (context && listeners.context !== context)
      ) {
        events.push(listeners);
      }
    } else {
      for (var i = 0, length = listeners.length; i < length; i++) {
        if (
             listeners[i].fn !== fn
          || (once && !listeners[i].once)
          || (context && listeners[i].context !== context)
        ) {
          events.push(listeners[i]);
        }
      }
    }
  }

  //
  // Reset the array, or remove it completely if we have no more listeners.
  //
  if (events.length) {
    this._events[evt] = events.length === 1 ? events[0] : events;
  } else {
    delete this._events[evt];
  }

  return this;
};

/**
 * Remove all listeners or only the listeners for the specified event.
 *
 * @param {String} event The event want to remove all listeners for.
 * @api public
 */
EventEmitter.prototype.removeAllListeners = function removeAllListeners(event) {
  if (!this._events) return this;

  if (event) delete this._events[prefix ? prefix + event : event];
  else this._events = prefix ? {} : Object.create(null);

  return this;
};

//
// Alias methods names because people roll like that.
//
EventEmitter.prototype.off = EventEmitter.prototype.removeListener;
EventEmitter.prototype.addListener = EventEmitter.prototype.on;

//
// This function doesn't apply anymore.
//
EventEmitter.prototype.setMaxListeners = function setMaxListeners() {
  return this;
};

//
// Expose the prefix.
//
EventEmitter.prefixed = prefix;

//
// Expose the module.
//
if ('undefined' !== typeof module) {
  module.exports = EventEmitter;
}

},{}],2:[function(require,module,exports){
/**
 * Copyright (c) 2015-present, Facebook, Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 */

'use strict';

var shallowEqual = require('fbjs/lib/shallowEqual');

module.exports = {
  shouldComponentUpdate: function(nextProps, nextState) {
    return (
      !shallowEqual(this.props, nextProps) ||
      !shallowEqual(this.state, nextState)
    );
  }
};

},{"fbjs/lib/shallowEqual":3}],3:[function(require,module,exports){
/**
 * Copyright (c) 2013-present, Facebook, Inc.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 *
 * @typechecks
 * 
 */

/*eslint-disable no-self-compare */

'use strict';

var hasOwnProperty = Object.prototype.hasOwnProperty;

/**
 * inlined Object.is polyfill to avoid requiring consumers ship their own
 * https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is
 */
function is(x, y) {
  // SameValue algorithm
  if (x === y) {
    // Steps 1-5, 7-10
    // Steps 6.b-6.e: +0 != -0
    // Added the nonzero y check to make Flow happy, but it is redundant
    return x !== 0 || y !== 0 || 1 / x === 1 / y;
  } else {
    // Step 6.a: NaN == NaN
    return x !== x && y !== y;
  }
}

/**
 * Performs equality by iterating through keys on an object and returning false
 * when any key has values which are not strictly equal between the arguments.
 * Returns true when the values of all keys are strictly equal.
 */
function shallowEqual(objA, objB) {
  if (is(objA, objB)) {
    return true;
  }

  if (typeof objA !== 'object' || objA === null || typeof objB !== 'object' || objB === null) {
    return false;
  }

  var keysA = Object.keys(objA);
  var keysB = Object.keys(objB);

  if (keysA.length !== keysB.length) {
    return false;
  }

  // Test for A's keys different from B.
  for (var i = 0; i < keysA.length; i++) {
    if (!hasOwnProperty.call(objB, keysA[i]) || !is(objA[keysA[i]], objB[keysA[i]])) {
      return false;
    }
  }

  return true;
}

module.exports = shallowEqual;
},{}],4:[function(require,module,exports){
/**
 * A module of methods that you want to include in all actions.
 * This module is consumed by `createAction`.
 */
"use strict";

module.exports = {};
},{}],5:[function(require,module,exports){
"use strict";

exports.createdStores = [];

exports.createdActions = [];

exports.reset = function () {
    while (exports.createdStores.length) {
        exports.createdStores.pop();
    }
    while (exports.createdActions.length) {
        exports.createdActions.pop();
    }
};
},{}],6:[function(require,module,exports){
"use strict";

var _ = require("./utils"),
    maker = require("./joins").instanceJoinCreator;

/**
 * Extract child listenables from a parent from their
 * children property and return them in a keyed Object
 *
 * @param {Object} listenable The parent listenable
 */
var mapChildListenables = function mapChildListenables(listenable) {
    var i = 0,
        children = {},
        childName;
    for (; i < (listenable.children || []).length; ++i) {
        childName = listenable.children[i];
        if (listenable[childName]) {
            children[childName] = listenable[childName];
        }
    }
    return children;
};

/**
 * Make a flat dictionary of all listenables including their
 * possible children (recursively), concatenating names in camelCase.
 *
 * @param {Object} listenables The top-level listenables
 */
var flattenListenables = function flattenListenables(listenables) {
    var flattened = {};
    for (var key in listenables) {
        var listenable = listenables[key];
        var childMap = mapChildListenables(listenable);

        // recursively flatten children
        var children = flattenListenables(childMap);

        // add the primary listenable and chilren
        flattened[key] = listenable;
        for (var childKey in children) {
            var childListenable = children[childKey];
            flattened[key + _.capitalize(childKey)] = childListenable;
        }
    }

    return flattened;
};

/**
 * A module of methods related to listening.
 */
module.exports = {

    /**
     * An internal utility function used by `validateListening`
     *
     * @param {Action|Store} listenable The listenable we want to search for
     * @returns {Boolean} The result of a recursive search among `this.subscriptions`
     */
    hasListener: function hasListener(listenable) {
        var i = 0,
            j,
            listener,
            listenables;
        for (; i < (this.subscriptions || []).length; ++i) {
            listenables = [].concat(this.subscriptions[i].listenable);
            for (j = 0; j < listenables.length; j++) {
                listener = listenables[j];
                if (listener === listenable || listener.hasListener && listener.hasListener(listenable)) {
                    return true;
                }
            }
        }
        return false;
    },

    /**
     * A convenience method that listens to all listenables in the given object.
     *
     * @param {Object} listenables An object of listenables. Keys will be used as callback method names.
     */
    listenToMany: function listenToMany(listenables) {
        var allListenables = flattenListenables(listenables);
        for (var key in allListenables) {
            var cbname = _.callbackName(key),
                localname = this[cbname] ? cbname : this[key] ? key : undefined;
            if (localname) {
                this.listenTo(allListenables[key], localname, this[cbname + "Default"] || this[localname + "Default"] || localname);
            }
        }
    },

    /**
     * Checks if the current context can listen to the supplied listenable
     *
     * @param {Action|Store} listenable An Action or Store that should be
     *  listened to.
     * @returns {String|Undefined} An error message, or undefined if there was no problem.
     */
    validateListening: function validateListening(listenable) {
        if (listenable === this) {
            return "Listener is not able to listen to itself";
        }
        if (!_.isFunction(listenable.listen)) {
            return listenable + " is missing a listen method";
        }
        if (listenable.hasListener && listenable.hasListener(this)) {
            return "Listener cannot listen to this listenable because of circular loop";
        }
    },

    /**
     * Sets up a subscription to the given listenable for the context object
     *
     * @param {Action|Store} listenable An Action or Store that should be
     *  listened to.
     * @param {Function|String} callback The callback to register as event handler
     * @param {Function|String} defaultCallback The callback to register as default handler
     * @returns {Object} A subscription obj where `stop` is an unsub function and `listenable` is the object being listened to
     */
    listenTo: function listenTo(listenable, callback, defaultCallback) {
        var desub,
            unsubscriber,
            subscriptionobj,
            subs = this.subscriptions = this.subscriptions || [];
        _.throwIf(this.validateListening(listenable));
        this.fetchInitialState(listenable, defaultCallback);
        desub = listenable.listen(this[callback] || callback, this);
        unsubscriber = function () {
            var index = subs.indexOf(subscriptionobj);
            _.throwIf(index === -1, "Tried to remove listen already gone from subscriptions list!");
            subs.splice(index, 1);
            desub();
        };
        subscriptionobj = {
            stop: unsubscriber,
            listenable: listenable
        };
        subs.push(subscriptionobj);
        return subscriptionobj;
    },

    /**
     * Stops listening to a single listenable
     *
     * @param {Action|Store} listenable The action or store we no longer want to listen to
     * @returns {Boolean} True if a subscription was found and removed, otherwise false.
     */
    stopListeningTo: function stopListeningTo(listenable) {
        var sub,
            i = 0,
            subs = this.subscriptions || [];
        for (; i < subs.length; i++) {
            sub = subs[i];
            if (sub.listenable === listenable) {
                sub.stop();
                _.throwIf(subs.indexOf(sub) !== -1, "Failed to remove listen from subscriptions list!");
                return true;
            }
        }
        return false;
    },

    /**
     * Stops all subscriptions and empties subscriptions array
     */
    stopListeningToAll: function stopListeningToAll() {
        var remaining,
            subs = this.subscriptions || [];
        while (remaining = subs.length) {
            subs[0].stop();
            _.throwIf(subs.length !== remaining - 1, "Failed to remove listen from subscriptions list!");
        }
    },

    /**
     * Used in `listenTo`. Fetches initial data from a publisher if it has a `getInitialState` method.
     * @param {Action|Store} listenable The publisher we want to get initial state from
     * @param {Function|String} defaultCallback The method to receive the data
     */
    fetchInitialState: function fetchInitialState(listenable, defaultCallback) {
        defaultCallback = defaultCallback && this[defaultCallback] || defaultCallback;
        var me = this;
        if (_.isFunction(defaultCallback) && _.isFunction(listenable.getInitialState)) {
            var data = listenable.getInitialState();
            if (data && _.isFunction(data.then)) {
                data.then(function () {
                    defaultCallback.apply(me, arguments);
                });
            } else {
                defaultCallback.call(this, data);
            }
        }
    },

    /**
     * The callback will be called once all listenables have triggered at least once.
     * It will be invoked with the last emission from each listenable.
     * @param {...Publishers} publishers Publishers that should be tracked.
     * @param {Function|String} callback The method to call when all publishers have emitted
     * @returns {Object} A subscription obj where `stop` is an unsub function and `listenable` is an array of listenables
     */
    joinTrailing: maker("last"),

    /**
     * The callback will be called once all listenables have triggered at least once.
     * It will be invoked with the first emission from each listenable.
     * @param {...Publishers} publishers Publishers that should be tracked.
     * @param {Function|String} callback The method to call when all publishers have emitted
     * @returns {Object} A subscription obj where `stop` is an unsub function and `listenable` is an array of listenables
     */
    joinLeading: maker("first"),

    /**
     * The callback will be called once all listenables have triggered at least once.
     * It will be invoked with all emission from each listenable.
     * @param {...Publishers} publishers Publishers that should be tracked.
     * @param {Function|String} callback The method to call when all publishers have emitted
     * @returns {Object} A subscription obj where `stop` is an unsub function and `listenable` is an array of listenables
     */
    joinConcat: maker("all"),

    /**
     * The callback will be called once all listenables have triggered.
     * If a callback triggers twice before that happens, an error is thrown.
     * @param {...Publishers} publishers Publishers that should be tracked.
     * @param {Function|String} callback The method to call when all publishers have emitted
     * @returns {Object} A subscription obj where `stop` is an unsub function and `listenable` is an array of listenables
     */
    joinStrict: maker("strict")
};
},{"./joins":13,"./utils":15}],7:[function(require,module,exports){
"use strict";

var _ = require("./utils");

/**
 * A module of methods for object that you want to be able to listen to.
 * This module is consumed by `createStore` and `createAction`
 */
module.exports = {

    /**
     * Hook used by the publisher that is invoked before emitting
     * and before `shouldEmit`. The arguments are the ones that the action
     * is invoked with. If this function returns something other than
     * undefined, that will be passed on as arguments for shouldEmit and
     * emission.
     */
    preEmit: function preEmit() {},

    /**
     * Hook used by the publisher after `preEmit` to determine if the
     * event should be emitted with given arguments. This may be overridden
     * in your application, default implementation always returns true.
     *
     * @returns {Boolean} true if event should be emitted
     */
    shouldEmit: function shouldEmit() {
        return true;
    },

    /**
     * Subscribes the given callback for action triggered
     *
     * @param {Function} callback The callback to register as event handler
     * @param {Mixed} [optional] bindContext The context to bind the callback with
     * @returns {Function} Callback that unsubscribes the registered event handler
     */
    listen: function listen(callback, bindContext) {
        bindContext = bindContext || this;
        var eventHandler = function eventHandler(args) {
            if (aborted) {
                return;
            }
            callback.apply(bindContext, args);
        },
            me = this,
            aborted = false;
        this.emitter.addListener(this.eventLabel, eventHandler);
        return function () {
            aborted = true;
            me.emitter.removeListener(me.eventLabel, eventHandler);
        };
    },

    /**
     * Publishes an event using `this.emitter` (if `shouldEmit` agrees)
     */
    trigger: function trigger() {
        var args = arguments,
            pre = this.preEmit.apply(this, args);
        args = pre === undefined ? args : _.isArguments(pre) ? pre : [].concat(pre);
        if (this.shouldEmit.apply(this, args)) {
            this.emitter.emit(this.eventLabel, args);
        }
    },

    /**
     * Tries to publish the event on the next tick
     */
    triggerAsync: function triggerAsync() {
        var args = arguments,
            me = this;
        _.nextTick(function () {
            me.trigger.apply(me, args);
        });
    },

    /**
     * Wraps the trigger mechanism with a deferral function.
     *
     * @param {Function} callback the deferral function,
     *        first argument is the resolving function and the
     *        rest are the arguments provided from the previous
     *        trigger invocation
     */
    deferWith: function deferWith(callback) {
        var oldTrigger = this.trigger,
            ctx = this,
            resolver = function resolver() {
            oldTrigger.apply(ctx, arguments);
        };
        this.trigger = function () {
            callback.apply(ctx, [resolver].concat([].splice.call(arguments, 0)));
        };
    }

};
},{"./utils":15}],8:[function(require,module,exports){
/**
 * A module of methods that you want to include in all stores.
 * This module is consumed by `createStore`.
 */
"use strict";

module.exports = {};
},{}],9:[function(require,module,exports){
"use strict";

module.exports = function (store, definition) {
    for (var name in definition) {
        if (Object.getOwnPropertyDescriptor && Object.defineProperty) {
            var propertyDescriptor = Object.getOwnPropertyDescriptor(definition, name);

            if (!propertyDescriptor.value || typeof propertyDescriptor.value !== "function" || !definition.hasOwnProperty(name)) {
                continue;
            }

            store[name] = definition[name].bind(store);
        } else {
            var property = definition[name];

            if (typeof property !== "function" || !definition.hasOwnProperty(name)) {
                continue;
            }

            store[name] = property.bind(store);
        }
    }

    return store;
};
},{}],10:[function(require,module,exports){
"use strict";

var _ = require("./utils"),
    ActionMethods = require("./ActionMethods"),
    PublisherMethods = require("./PublisherMethods"),
    Keep = require("./Keep");

var allowed = { preEmit: 1, shouldEmit: 1 };

/**
 * Creates an action functor object. It is mixed in with functions
 * from the `PublisherMethods` mixin. `preEmit` and `shouldEmit` may
 * be overridden in the definition object.
 *
 * @param {Object} definition The action object definition
 */
var createAction = function createAction(definition) {

    definition = definition || {};
    if (!_.isObject(definition)) {
        definition = { actionName: definition };
    }

    for (var a in ActionMethods) {
        if (!allowed[a] && PublisherMethods[a]) {
            throw new Error("Cannot override API method " + a + " in Reflux.ActionMethods. Use another method name or override it on Reflux.PublisherMethods instead.");
        }
    }

    for (var d in definition) {
        if (!allowed[d] && PublisherMethods[d]) {
            throw new Error("Cannot override API method " + d + " in action creation. Use another method name or override it on Reflux.PublisherMethods instead.");
        }
    }

    definition.children = definition.children || [];
    if (definition.asyncResult) {
        definition.children = definition.children.concat(["completed", "failed"]);
    }

    var i = 0,
        childActions = {};
    for (; i < definition.children.length; i++) {
        var name = definition.children[i];
        childActions[name] = createAction(name);
    }

    var context = _.extend({
        eventLabel: "action",
        emitter: new _.EventEmitter(),
        _isAction: true
    }, PublisherMethods, ActionMethods, definition);

    var functor = function functor() {
        var triggerType = functor.sync ? "trigger" : "triggerAsync";
        return functor[triggerType].apply(functor, arguments);
    };

    _.extend(functor, childActions, context);

    Keep.createdActions.push(functor);

    return functor;
};

module.exports = createAction;
},{"./ActionMethods":4,"./Keep":5,"./PublisherMethods":7,"./utils":15}],11:[function(require,module,exports){
"use strict";

var _ = require("./utils"),
    Keep = require("./Keep"),
    mixer = require("./mixer"),
    bindMethods = require("./bindMethods");

var allowed = { preEmit: 1, shouldEmit: 1 };

/**
 * Creates an event emitting Data Store. It is mixed in with functions
 * from the `ListenerMethods` and `PublisherMethods` mixins. `preEmit`
 * and `shouldEmit` may be overridden in the definition object.
 *
 * @param {Object} definition The data store object definition
 * @returns {Store} A data store instance
 */
module.exports = function (definition) {

    var StoreMethods = require("./StoreMethods"),
        PublisherMethods = require("./PublisherMethods"),
        ListenerMethods = require("./ListenerMethods");

    definition = definition || {};

    for (var a in StoreMethods) {
        if (!allowed[a] && (PublisherMethods[a] || ListenerMethods[a])) {
            throw new Error("Cannot override API method " + a + " in Reflux.StoreMethods. Use another method name or override it on Reflux.PublisherMethods / Reflux.ListenerMethods instead.");
        }
    }

    for (var d in definition) {
        if (!allowed[d] && (PublisherMethods[d] || ListenerMethods[d])) {
            throw new Error("Cannot override API method " + d + " in store creation. Use another method name or override it on Reflux.PublisherMethods / Reflux.ListenerMethods instead.");
        }
    }

    definition = mixer(definition);

    function Store() {
        var i = 0,
            arr;
        this.subscriptions = [];
        this.emitter = new _.EventEmitter();
        this.eventLabel = "change";
        bindMethods(this, definition);
        if (this.init && _.isFunction(this.init)) {
            this.init();
        }
        if (this.listenables) {
            arr = [].concat(this.listenables);
            for (; i < arr.length; i++) {
                this.listenToMany(arr[i]);
            }
        }
    }

    _.extend(Store.prototype, ListenerMethods, PublisherMethods, StoreMethods, definition);

    var store = new Store();
    Keep.createdStores.push(store);

    return store;
};
},{"./Keep":5,"./ListenerMethods":6,"./PublisherMethods":7,"./StoreMethods":8,"./bindMethods":9,"./mixer":14,"./utils":15}],12:[function(require,module,exports){
"use strict";

Object.defineProperty(exports, "__esModule", {
    value: true
});
var Reflux = {
    version: {
        "reflux-core": "0.3.0"
    }
};

Reflux.ActionMethods = require("./ActionMethods");

Reflux.ListenerMethods = require("./ListenerMethods");

Reflux.PublisherMethods = require("./PublisherMethods");

Reflux.StoreMethods = require("./StoreMethods");

Reflux.createAction = require("./createAction");

Reflux.createStore = require("./createStore");

var maker = require("./joins").staticJoinCreator;

Reflux.joinTrailing = Reflux.all = maker("last"); // Reflux.all alias for backward compatibility

Reflux.joinLeading = maker("first");

Reflux.joinStrict = maker("strict");

Reflux.joinConcat = maker("all");

var _ = Reflux.utils = require("./utils");

Reflux.EventEmitter = _.EventEmitter;

Reflux.Promise = _.Promise;

/**
 * Convenience function for creating a set of actions
 *
 * @param definitions the definitions for the actions to be created
 * @returns an object with actions of corresponding action names
 */
Reflux.createActions = (function () {
    var reducer = function reducer(definitions, actions) {
        Object.keys(definitions).forEach(function (actionName) {
            var val = definitions[actionName];
            actions[actionName] = Reflux.createAction(val);
        });
    };

    return function (definitions) {
        var actions = {};
        if (definitions instanceof Array) {
            definitions.forEach(function (val) {
                if (_.isObject(val)) {
                    reducer(val, actions);
                } else {
                    actions[val] = Reflux.createAction(val);
                }
            });
        } else {
            reducer(definitions, actions);
        }
        return actions;
    };
})();

/**
 * Sets the eventmitter that Reflux uses
 */
Reflux.setEventEmitter = function (ctx) {
    Reflux.EventEmitter = _.EventEmitter = ctx;
};

/**
 * Sets the method used for deferring actions and stores
 */
Reflux.nextTick = function (nextTick) {
    _.nextTick = nextTick;
};

Reflux.use = function (pluginCb) {
    pluginCb(Reflux);
};

/**
 * Provides the set of created actions and stores for introspection
 */
/*eslint-disable no-underscore-dangle*/
Reflux.__keep = require("./Keep");
/*eslint-enable no-underscore-dangle*/

/**
 * Warn if Function.prototype.bind not available
 */
if (!Function.prototype.bind) {
    console.error("Function.prototype.bind not available. " + "ES5 shim required. " + "https://github.com/spoike/refluxjs#es5");
}

exports["default"] = Reflux;
module.exports = exports["default"];
},{"./ActionMethods":4,"./Keep":5,"./ListenerMethods":6,"./PublisherMethods":7,"./StoreMethods":8,"./createAction":10,"./createStore":11,"./joins":13,"./utils":15}],13:[function(require,module,exports){
/**
 * Internal module used to create static and instance join methods
 */

"use strict";

var createStore = require("./createStore"),
    _ = require("./utils");

var slice = Array.prototype.slice,
    strategyMethodNames = {
    strict: "joinStrict",
    first: "joinLeading",
    last: "joinTrailing",
    all: "joinConcat"
};

/**
 * Used in `index.js` to create the static join methods
 * @param {String} strategy Which strategy to use when tracking listenable trigger arguments
 * @returns {Function} A static function which returns a store with a join listen on the given listenables using the given strategy
 */
exports.staticJoinCreator = function (strategy) {
    return function () /* listenables... */{
        var listenables = slice.call(arguments);
        return createStore({
            init: function init() {
                this[strategyMethodNames[strategy]].apply(this, listenables.concat("triggerAsync"));
            }
        });
    };
};

/**
 * Used in `ListenerMethods.js` to create the instance join methods
 * @param {String} strategy Which strategy to use when tracking listenable trigger arguments
 * @returns {Function} An instance method which sets up a join listen on the given listenables using the given strategy
 */
exports.instanceJoinCreator = function (strategy) {
    return function () /* listenables..., callback*/{
        _.throwIf(arguments.length < 2, "Cannot create a join with less than 2 listenables!");
        var listenables = slice.call(arguments),
            callback = listenables.pop(),
            numberOfListenables = listenables.length,
            join = {
            numberOfListenables: numberOfListenables,
            callback: this[callback] || callback,
            listener: this,
            strategy: strategy
        },
            i,
            cancels = [],
            subobj;
        for (i = 0; i < numberOfListenables; i++) {
            _.throwIf(this.validateListening(listenables[i]));
        }
        for (i = 0; i < numberOfListenables; i++) {
            cancels.push(listenables[i].listen(newListener(i, join), this));
        }
        reset(join);
        subobj = { listenable: listenables };
        subobj.stop = makeStopper(subobj, cancels, this);
        this.subscriptions = (this.subscriptions || []).concat(subobj);
        return subobj;
    };
};

// ---- internal join functions ----

function makeStopper(subobj, cancels, context) {
    return function () {
        var i,
            subs = context.subscriptions,
            index = subs ? subs.indexOf(subobj) : -1;
        _.throwIf(index === -1, "Tried to remove join already gone from subscriptions list!");
        for (i = 0; i < cancels.length; i++) {
            cancels[i]();
        }
        subs.splice(index, 1);
    };
}

function reset(join) {
    join.listenablesEmitted = new Array(join.numberOfListenables);
    join.args = new Array(join.numberOfListenables);
}

function newListener(i, join) {
    return function () {
        var callargs = slice.call(arguments);
        if (join.listenablesEmitted[i]) {
            switch (join.strategy) {
                case "strict":
                    throw new Error("Strict join failed because listener triggered twice.");
                case "last":
                    join.args[i] = callargs;break;
                case "all":
                    join.args[i].push(callargs);
            }
        } else {
            join.listenablesEmitted[i] = true;
            join.args[i] = join.strategy === "all" ? [callargs] : callargs;
        }
        emitIfAllListenablesEmitted(join);
    };
}

function emitIfAllListenablesEmitted(join) {
    for (var i = 0; i < join.numberOfListenables; i++) {
        if (!join.listenablesEmitted[i]) {
            return;
        }
    }
    join.callback.apply(join.listener, join.args);
    reset(join);
}
},{"./createStore":11,"./utils":15}],14:[function(require,module,exports){
"use strict";

var _ = require("./utils");

module.exports = function mix(def) {
    var composed = {
        init: [],
        preEmit: [],
        shouldEmit: []
    };

    var updated = (function mixDef(mixin) {
        var mixed = {};
        if (mixin.mixins) {
            mixin.mixins.forEach(function (subMixin) {
                _.extend(mixed, mixDef(subMixin));
            });
        }
        _.extend(mixed, mixin);
        Object.keys(composed).forEach(function (composable) {
            if (mixin.hasOwnProperty(composable)) {
                composed[composable].push(mixin[composable]);
            }
        });
        return mixed;
    })(def);

    if (composed.init.length > 1) {
        updated.init = function () {
            var args = arguments;
            composed.init.forEach(function (init) {
                init.apply(this, args);
            }, this);
        };
    }
    if (composed.preEmit.length > 1) {
        updated.preEmit = function () {
            return composed.preEmit.reduce((function (args, preEmit) {
                var newValue = preEmit.apply(this, args);
                return newValue === undefined ? args : [newValue];
            }).bind(this), arguments);
        };
    }
    if (composed.shouldEmit.length > 1) {
        updated.shouldEmit = function () {
            var args = arguments;
            return !composed.shouldEmit.some(function (shouldEmit) {
                return !shouldEmit.apply(this, args);
            }, this);
        };
    }
    Object.keys(composed).forEach(function (composable) {
        if (composed[composable].length === 1) {
            updated[composable] = composed[composable][0];
        }
    });

    return updated;
};
},{"./utils":15}],15:[function(require,module,exports){
"use strict";

Object.defineProperty(exports, "__esModule", {
    value: true
});
exports.capitalize = capitalize;
exports.callbackName = callbackName;
exports.isObject = isObject;
exports.extend = extend;
exports.isFunction = isFunction;
exports.object = object;
exports.isArguments = isArguments;
exports.throwIf = throwIf;

function capitalize(string) {
    return string.charAt(0).toUpperCase() + string.slice(1);
}

function callbackName(string, prefix) {
    prefix = prefix || "on";
    return prefix + exports.capitalize(string);
}

/*
 * isObject, extend, isFunction, isArguments are taken from undescore/lodash in
 * order to remove the dependency
 */

function isObject(obj) {
    var type = typeof obj;
    return type === "function" || type === "object" && !!obj;
}

function extend(obj) {
    if (!isObject(obj)) {
        return obj;
    }
    var source, prop;
    for (var i = 1, length = arguments.length; i < length; i++) {
        source = arguments[i];
        for (prop in source) {
            if (Object.getOwnPropertyDescriptor && Object.defineProperty) {
                var propertyDescriptor = Object.getOwnPropertyDescriptor(source, prop);
                Object.defineProperty(obj, prop, propertyDescriptor);
            } else {
                obj[prop] = source[prop];
            }
        }
    }
    return obj;
}

function isFunction(value) {
    return typeof value === "function";
}

exports.EventEmitter = require("eventemitter3");

exports.nextTick = function (callback) {
    setTimeout(callback, 0);
};

function object(keys, vals) {
    var o = {},
        i = 0;
    for (; i < keys.length; i++) {
        o[keys[i]] = vals[i];
    }
    return o;
}

function isArguments(value) {
    return typeof value === "object" && "callee" in value && typeof value.length === "number";
}

function throwIf(val, msg) {
    if (val) {
        throw Error(msg || val);
    }
}
},{"eventemitter3":1}],16:[function(require,module,exports){
var _ = require('reflux-core/lib/utils'),
    ListenerMethods = require('reflux-core/lib/ListenerMethods');

/**
 * A module meant to be consumed as a mixin by a React component. Supplies the methods from
 * `ListenerMethods` mixin and takes care of teardown of subscriptions.
 * Note that if you're using the `connect` mixin you don't need this mixin, as connect will
 * import everything this mixin contains!
 */
module.exports = _.extend({

    /**
     * Cleans up all listener previously registered.
     */
    componentWillUnmount: ListenerMethods.stopListeningToAll

}, ListenerMethods);

},{"reflux-core/lib/ListenerMethods":6,"reflux-core/lib/utils":15}],17:[function(require,module,exports){
var ListenerMethods = require('reflux-core/lib/ListenerMethods'),
    ListenerMixin = require('./ListenerMixin'),
    _ = require('reflux-core/lib/utils');

module.exports = function(listenable,key){
    return {
        getInitialState: function(){
            if (!_.isFunction(listenable.getInitialState)) {
                return {};
            } else if (key === undefined) {
                return listenable.getInitialState();
            } else {
                return _.object([key],[listenable.getInitialState()]);
            }
        },
        componentDidMount: function(){
            _.extend(this,ListenerMethods);
            var me = this, cb = (key === undefined ? this.setState : function(v){
                if (typeof me.isMounted === "undefined" || me.isMounted() === true) {
                    me.setState(_.object([key],[v]));
                }
            });
            this.listenTo(listenable,cb);
        },
        componentWillUnmount: ListenerMixin.componentWillUnmount
    };
};

},{"./ListenerMixin":16,"reflux-core/lib/ListenerMethods":6,"reflux-core/lib/utils":15}],18:[function(require,module,exports){
var ListenerMethods = require('reflux-core/lib/ListenerMethods'),
    ListenerMixin = require('./ListenerMixin'),
    _ = require('reflux-core/lib/utils');

module.exports = function(listenable, key, filterFunc) {
    filterFunc = _.isFunction(key) ? key : filterFunc;
    return {
        getInitialState: function() {
            if (!_.isFunction(listenable.getInitialState)) {
                return {};
            } else if (_.isFunction(key)) {
                return filterFunc.call(this, listenable.getInitialState());
            } else {
                // Filter initial payload from store.
                var result = filterFunc.call(this, listenable.getInitialState());
                if (typeof(result) !== "undefined") {
                    return _.object([key], [result]);
                } else {
                    return {};
                }
            }
        },
        componentDidMount: function() {
            _.extend(this, ListenerMethods);
            var me = this;
            var cb = function(value) {
                if (_.isFunction(key)) {
                    me.setState(filterFunc.call(me, value));
                } else {
                    var result = filterFunc.call(me, value);
                    me.setState(_.object([key], [result]));
                }
            };

            this.listenTo(listenable, cb);
        },
        componentWillUnmount: ListenerMixin.componentWillUnmount
    };
};


},{"./ListenerMixin":16,"reflux-core/lib/ListenerMethods":6,"reflux-core/lib/utils":15}],19:[function(require,module,exports){
var Reflux = require('reflux-core');

Reflux.connect = require('./connect');

Reflux.connectFilter = require('./connectFilter');

Reflux.ListenerMixin = require('./ListenerMixin');

Reflux.listenTo = require('./listenTo');

Reflux.listenToMany = require('./listenToMany');

module.exports = Reflux;

},{"./ListenerMixin":16,"./connect":17,"./connectFilter":18,"./listenTo":20,"./listenToMany":21,"reflux-core":12}],20:[function(require,module,exports){
var ListenerMethods = require('reflux-core/lib/ListenerMethods');

/**
 * A mixin factory for a React component. Meant as a more convenient way of using the `ListenerMixin`,
 * without having to manually set listeners in the `componentDidMount` method.
 *
 * @param {Action|Store} listenable An Action or Store that should be
 *  listened to.
 * @param {Function|String} callback The callback to register as event handler
 * @param {Function|String} defaultCallback The callback to register as default handler
 * @returns {Object} An object to be used as a mixin, which sets up the listener for the given listenable.
 */
module.exports = function(listenable,callback,initial){
    return {
        /**
         * Set up the mixin before the initial rendering occurs. Import methods from `ListenerMethods`
         * and then make the call to `listenTo` with the arguments provided to the factory function
         */
        componentDidMount: function() {
            for(var m in ListenerMethods){
                if (this[m] !== ListenerMethods[m]){
                    if (this[m]){
                        throw "Can't have other property '"+m+"' when using Reflux.listenTo!";
                    }
                    this[m] = ListenerMethods[m];
                }
            }
            this.listenTo(listenable,callback,initial);
        },
        /**
         * Cleans up all listener previously registered.
         */
        componentWillUnmount: ListenerMethods.stopListeningToAll
    };
};

},{"reflux-core/lib/ListenerMethods":6}],21:[function(require,module,exports){
var ListenerMethods = require('reflux-core/lib/ListenerMethods');

/**
 * A mixin factory for a React component. Meant as a more convenient way of using the `listenerMixin`,
 * without having to manually set listeners in the `componentDidMount` method. This version is used
 * to automatically set up a `listenToMany` call.
 *
 * @param {Object} listenables An object of listenables
 * @returns {Object} An object to be used as a mixin, which sets up the listeners for the given listenables.
 */
module.exports = function(listenables){
    return {
        /**
         * Set up the mixin before the initial rendering occurs. Import methods from `ListenerMethods`
         * and then make the call to `listenTo` with the arguments provided to the factory function
         */
        componentDidMount: function() {
            for(var m in ListenerMethods){
                if (this[m] !== ListenerMethods[m]){
                    if (this[m]){
                        throw "Can't have other property '"+m+"' when using Reflux.listenToMany!";
                    }
                    this[m] = ListenerMethods[m];
                }
            }
            this.listenToMany(listenables);
        },
        /**
         * Cleans up all listener previously registered.
         */
        componentWillUnmount: ListenerMethods.stopListeningToAll
    };
};

},{"reflux-core/lib/ListenerMethods":6}],22:[function(require,module,exports){
'use strict';

Object.defineProperty(exports, "__esModule", {
    value: true
});

var _reflux = require('reflux');

var _reflux2 = _interopRequireDefault(_reflux);

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }

console.log('actions');
exports.default = _reflux2.default.createActions(['setCount', 'setRounding', 'recalc', 'setBrush', 'setParam', 'setKind', 'setProgress', 'gotData', 'gotHint']);

},{"reflux":19}],23:[function(require,module,exports){
'use strict';

Object.defineProperty(exports, "__esModule", {
    value: true
});

var _reflux = require('reflux');

var _reflux2 = _interopRequireDefault(_reflux);

var _reactAddonsPureRenderMixin = require('react-addons-pure-render-mixin');

var _reactAddonsPureRenderMixin2 = _interopRequireDefault(_reactAddonsPureRenderMixin);

var _stores = require('./stores');

var _actions = require('./actions');

var _actions2 = _interopRequireDefault(_actions);

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }

var d3 = window.d3;
var React = window.React;


function drawTheGraph(el, data) {
    if (!data) {
        return;
    }

    var highest = Math.max.apply(null, data.map(function (d) {
        return d.frequency;
    }));

    el.innerHTML = '';
    var margin = { top: 20, right: 20, bottom: 30, left: 40 },
        width = 960 - margin.left - margin.right,
        height = 500 - margin.top - margin.bottom;

    var x = d3.scale.linear().range([0, width]);

    var y = d3.scale.linear().range([0, height]);

    var svg = d3.select(el).append('svg').attr("width", width + margin.left + margin.right).attr("height", height + margin.top + margin.bottom).append('g').attr("transform", "translate(" + margin.left + "," + margin.top + ")");

    var xAxis = d3.svg.axis().scale(x).orient('bottom');

    var yAxis = d3.svg.axis().scale(y).orient('left').ticks(10, '%');

    var brush = d3.svg.brush().x(x).on("brush", function (evt) {
        _actions2.default.setBrush(brush.extent());
    });

    var loss = data.length > 0 && data[0].loss;
    var top = Math.max.apply(null, data.map(function (d) {
        return d.power;
    }));
    x.domain(loss ? [0, (top || 1) * 1.05] : [-100, 105]);
    y.domain([highest * 1.3, 0]);

    svg.append('g').attr('class', 'x axis').attr('transform', 'translate(0, ' + height + ')').call(xAxis);

    svg.append('g').attr('class', 'y axis').call(yAxis).append('text').attr('transform', 'rotate(-90)').attr('y', 6).attr('dy', '.71em').style('text-anchor', 'end').text('Frequency');

    svg.selectAll('bar').data(data).enter().append('rect').attr('class', 'bar').attr('x', function (d) {
        return x(d.power);
    }).attr('width', 3).attr('y', function (d) {
        return y(d.frequency);
    }).attr('height', function (d) {
        return height - y(d.frequency);
    });

    svg.append("g").attr("class", "x brush").call(brush).selectAll("rect").attr("y", -6).attr("height", height + 7);
}

var Graph = React.createClass({
    displayName: 'Graph',

    mixins: [_reflux2.default.connect(_stores.graphDataStore, 'data'), _reactAddonsPureRenderMixin2.default],

    componentDidUpdate: function componentDidUpdate() {
        var el = ReactDOM.findDOMNode(this);
        drawTheGraph(el, this.state.data);
    },
    render: function render() {
        return React.createElement('div', null);
    }
});

exports.default = Graph;

},{"./actions":22,"./stores":28,"react-addons-pure-render-mixin":2,"reflux":19}],24:[function(require,module,exports){
'use strict';

Object.defineProperty(exports, "__esModule", {
    value: true
});
exports.FloatInput = exports.SkillInput = undefined;
exports.act_float = act_float;

var _reactAddonsPureRenderMixin = require('react-addons-pure-render-mixin');

var _reactAddonsPureRenderMixin2 = _interopRequireDefault(_reactAddonsPureRenderMixin);

var _actions = require('./actions');

var _actions2 = _interopRequireDefault(_actions);

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }

var Input = window.ReactBootstrap.Input;
function act_float(key) {

    return function (evt) {
        var obj = {};
        obj[key] = parseFloat(String(evt.target.value).replace(',', '.'));
        _actions2.default.setParam(obj);
    };
}

var SkillInput = exports.SkillInput = React.createClass({
    displayName: 'SkillInput',
    render: function render() {
        return React.createElement(FloatInput, {
            label: this.props.label || "Skill",
            value: this.props.skill,
            name: 'skill'
        });
    }
});

var FloatInput = exports.FloatInput = React.createClass({
    displayName: 'FloatInput',

    mixins: [_reactAddonsPureRenderMixin2.default],
    getInitialState: function getInitialState() {
        return { value: this.props.value };
    },
    setValue: function setValue(evt) {
        var value = evt.target.value;
        this.setState({ value: value });
        act_float(this.props.name)(evt);
    },
    render: function render() {
        return React.createElement(Input, {
            label: this.props.label,
            type: 'text',
            value: this.state.value,
            onChange: this.setValue
        });
    }
});

},{"./actions":22,"react-addons-pure-render-mixin":2}],25:[function(require,module,exports){
'use strict';

Object.defineProperty(exports, "__esModule", {
    value: true
});

var _reflux = require('reflux');

var _reflux2 = _interopRequireDefault(_reflux);

var _reactAddonsPureRenderMixin = require('react-addons-pure-render-mixin');

var _reactAddonsPureRenderMixin2 = _interopRequireDefault(_reactAddonsPureRenderMixin);

var _actions = require('./actions');

var _actions2 = _interopRequireDefault(_actions);

var _stores = require('./stores');

var _inputWidgets = require('./inputWidgets');

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }

var React = window.React;
var _window$ReactBootstra = window.ReactBootstrap,
    Row = _window$ReactBootstra.Row,
    Col = _window$ReactBootstra.Col,
    Input = _window$ReactBootstra.Input;


function fmt(v) {
    return (Math.round(v * 10) / 10).toFixed(1);
}

function bonusSelect(label, key, value, options, isNumber) {
    return React.createElement(
        Input,
        {
            type: 'select',
            label: label,
            value: String(value),
            onChange: function onChange(evt) {
                var obj = {};
                obj[key] = isNumber ? parseFloat(evt.target.value) : evt.target.value;
                _actions2.default.setParam(obj);
            }
        },
        options.map(function (o) {
            return React.createElement('option', { key: String(o[0]), value: String(o[0]) }, o[1]);
        })
    );
}

function bonusCheckbox(label, key, value) {
    return React.createElement(Input, {
        type: 'checkbox',
        label: label,
        checked: !!value,
        onChange: function onChange(evt) {
            var obj = {};
            obj[key] = !!evt.target.checked;
            _actions2.default.setParam(obj);
        }
    });
}

function bonusFloat(label, key, value) {
    return React.createElement(_inputWidgets.FloatInput, { key: key, label: label, name: key, value: value });
}

function col(md, child) {
    return React.createElement(Col, { md: md }, child);
}

var linkOptions = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) {
    return [n, n === 0 ? '0' : n + ' (+' + 3 * n + ' difficulty)'];
});

function linkNotes(s) {
    var notes = [];
    // CreatureBehaviour: another link is allowed while Channeling / 10 > current number of links.
    if (s.links > Math.ceil(s.skill / 10)) {
        notes.push('Maximum number of links at this skill: ' + Math.ceil(s.skill / 10) + '.');
    }
    if (s.links > 2) {
        // WO patch notes 11 Aug 2020: no penalty up to 2 links, above that 15% for each, max 90%.
        // It is unclear whether only links above 2 count, or all of them.
        var low = Math.min(90, 15 * (s.links - 2)), high = Math.min(90, 15 * s.links);
        notes.push('Skillgain reduced by ' + (low === high ? low + '%' : low + '% (if counted from the 3rd link) or ' + high + '% (if all links count)') + '. The skillgain result below does not include this penalty.');
    }
    return notes.map(function (t) {
        return React.createElement('p', { key: t, className: 'text-danger', style: { margin: '10px 0 0' } }, t);
    });
}

function bonusSummary(b, s) {
    var religion = s.religion;
    var rows = [];
    if (!b.manual) {
        rows.push(['Domain', fmt(b.domain) + (b.strength ? ' (strength ' + b.strength + ')' : '')]);
        rows.push(['Alignment \u2212 49', fmt(b.align)]);
        rows.push(['Deed', fmt(b.deed)]);
        rows.push(['Armour', '\u00d7' + b.armour.toFixed(2)]);
        if (b.rune !== 1) {
            rows.push(['Rune', '\u00d7' + b.rune.toFixed(2)]);
        }
    }
    rows.push(['Total', fmt(b.total)]);
    if (s.wounds > 0) {
        rows.push(['Wounds (skill)', '\u00d7' + window.woundFactor(s.wounds).toFixed(2)]);
    }
    rows.push(['Difficulty', fmt(s.difficulty + 3 * s.links) + (s.links ? ' (incl. links +' + 3 * s.links + ')' : '')]);
    return React.createElement(
        'div',
        { className: 'well', id: 'bonus-summary' },
        React.createElement('h4', { style: { marginTop: 0 } }, 'Bonus: ' + fmt(b.capped) + (b.total > 70 ? ' (limit 70)' : '')),
        React.createElement(
            'dl',
            { className: 'dl-horizontal', style: { marginBottom: 0 } },
            rows.map(function (r) {
                return [React.createElement('dt', { key: r[0] + 't' }, r[0]), React.createElement('dd', { key: r[0] + 'd' }, r[1])];
            })
        ),
        !b.manual && religion > 0 ? React.createElement('p', { style: { margin: '10px 0 0' } }, b.total >= 70 ? 'Religion adds nothing here, the bonus is already at its maximum of 70.' : 'Religion can add 0 to 10 points to this bonus. The amount is random for each cast: the higher your Religion skill and the easier the spell, the more it usually adds. It is included automatically when you click Calculate.') : null,
        linkNotes(s)
    );
}

var FixedInputs = React.createClass({
    displayName: 'FixedInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        var s = this.state;
        var b = window.castBonus(s);
        var item = s.target !== 'other';
        var parts = s.manual ? React.createElement(Row, null, col(3, bonusFloat('Bonus', 'bonus', s.bonus))) : React.createElement(
            'div',
            null,
            React.createElement(
                Row,
                null,
                col(3, bonusFloat('Alignment', 'alignment', s.alignment)),
                col(3, bonusSelect('Worst armour piece (helmet ignored)', 'armour', s.armour, [[0.3, 'none / cloth / leather (+0.3)'], [0, 'studded (0)'], [-0.15, 'chain (\u22120.15)'], [-0.3, 'plate / drake / dragonscale (\u22120.3)']], true)),
                col(3, item ? bonusFloat('Deed bonus (0\u201330)', 'deed', s.deed) : null),
                col(3, item ? bonusSelect('Rune on the item', 'rune', s.rune, [[0, 'none'], [0.05, 'enchant success 5%'], [0.1, 'enchant success 10%']], true) : null)
            ),
            React.createElement(
                Row,
                null,
                col(3, bonusFloat('Faith', 'faith', s.faith)),
                col(3, bonusSelect('Strongest domain', 'domain', s.domain, [['own', 'my deity'], ['other', 'another deity'], ['none', 'none']])),
                col(3, s.domain === 'own' ? bonusFloat('Altar QL', 'altar_ql', s.altar_ql) : null),
                col(3, s.domain === 'own' ? bonusFloat('Distance from altar (tiles)', 'altar_dist', s.altar_dist) : null)
            ),
            React.createElement(
                Row,
                null,
                col(3, bonusFloat('Religion skill (0 = ignore)', 'religion', s.religion)),
                col(6, s.domain === 'own' ? bonusCheckbox('Altar on another level (surface / cave)', 'other_level', s.other_level) : null)
            )
        );
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                col(3, React.createElement(_inputWidgets.SkillInput, { skill: s.skill })),
                col(3, bonusFloat('Spell difficulty (without links)', 'difficulty', s.difficulty)),
                col(3, bonusSelect('Number of links', 'links', s.links, linkOptions, true)),
                col(3, bonusSelect('Spell target', 'target', s.target, [['item', 'item / altar'], ['other', 'creature / wound / tile']]))
            ),
            parts,
            React.createElement(
                Row,
                null,
                col(3, bonusCheckbox('Benediction (flat +5)', 'benediction', s.benediction)),
                col(3, bonusCheckbox('Enter bonus manually', 'manual', s.manual)),
                col(4, bonusFloat('Neck / nose / internal head wounds (% of health)', 'wounds', s.wounds))
            ),
            React.createElement(Row, null, col(6, bonusSummary(b, s))),
            React.createElement(Input, {
                type: 'submit',
               value: 'Calculate',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var MiningInputs = React.createClass({
    displayName: 'MiningInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        var s = this.state;
        // The Pickaxe skill is a helper of Mining in one view and the main skill in the other: keep one value for it.
        var pickSkill = function pickSkill(evt) {
            var which = evt.target.value;
            if (which !== s.which) {
                _actions2.default.setParam(which === 'pickaxe' ? { which: which, level_mining: s.skill, skill: s.pick_skill } : { which: which, pick_skill: s.skill, skill: s.level_mining });
            }
        };
        var pickaxe = s.which === 'pickaxe';
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 5 }, React.createElement(Input, { type: 'select', label: 'Show results and hints for', value: s.which, onChange: pickSkill },
                    React.createElement('option', { value: 'mining' }, 'Mining'),
                    React.createElement('option', { value: 'pickaxe' }, 'Pickaxe')))
            ),
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.SkillInput, { key: s.which, label: pickaxe ? 'Pickaxe skill' : 'Mining skill', skill: s.skill })),
                pickaxe ? null : React.createElement(Col, { mdOffset: 1, md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Pickaxe skill', name: 'pick_skill', value: s.pick_skill })),
                React.createElement(Col, { mdOffset: 1, md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Pickaxe ql', name: 'pick_ql', value: s.pick_ql })),
                React.createElement(Col, { mdOffset: 1, md: 3 }, bonusSelect('vein difficulty', 'difficulty', s.difficulty, [[1, '1 (Surface rock/tunneling)'], [2, '2 (Cave rock/zinc)'], [3, '3 (Iron)'], [10, '10 (Tin)'], [20, '20 (Copper/slate/lead)'], [30, '30 (Rock salt)'], [35, '35 (Silver)'], [40, '40 (Gold/reinforced/marble)'], [45, '45 (Sandstone)'], [55, '55 (Glimmersteel)'], [60, '60 (Adamantine)']], true))
            ),
            React.createElement(Input, { type: 'submit', value: 'Calculate', label: ' ', labelClassName: 'col-xs-2', wrapperClassName: 'col-xs-2' })
        );
    }
});

var MiningQLInputs = React.createClass({
    displayName: 'MiningQLInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Mining skill', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Pickaxe skill',
                        name: 'pick_skill',
                        value: this.state.pick_skill
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Pickaxe ql',
                        name: 'pick_ql',
                        value: this.state.pick_ql
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(
                        Input,
                        {
                            type: 'select',
                            label: 'vein difficulty',
                            ref: 'bonus',
                            value: this.state.difficulty,
                            onChange: (0, _inputWidgets.act_float)('difficulty')
                        },
                        React.createElement(
                            'option',
                            { value: '2' },
                            '2 (Rock/zinc)'
                        ),
                        React.createElement(
                            'option',
                            { value: '3' },
                            '3 (Iron)'
                        ),
                        React.createElement(
                            'option',
                            { value: '10' },
                            '10 (Tin)'
                        ),
                        React.createElement(
                            'option',
                            { value: '20' },
                            '20 (Copper/slate/lead)'
                        ),
                        React.createElement(
                            'option',
                            { value: '30' },
                            '30 (Rock salt)'
                        ),
                        React.createElement(
                            'option',
                            { value: '35' },
                            '35 (Silver)'
                        ),
                        React.createElement(
                            'option',
                            { value: '40' },
                            '40 (Gold/reinforced/marble)'
                        ),
                        React.createElement(
                            'option',
                            { value: '45' },
                            '45 (Sandstone)'
                        ),
                        React.createElement(
                            'option',
                            { value: '55' },
                            '55 (Glimmersteel)'
                        ),
                        React.createElement(
                            'option',
                            { value: '60' },
                            '60 (Adamantine)'
                        )
                    )
                ),
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Vein ql modifier (0 - 79)',
                        name: 'vein_ql',
                        value: this.state.vein_ql
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Pick imbue power',
                        name: 'imbue',
                        value: this.state.imbue
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(
                        Input,
                        {
                            label: 'Pick rarity',
                            type: 'select',
                            value: this.state.pick_rarity,
                            onChange: (0, _inputWidgets.act_float)('pick_rarity')
                        },
                        React.createElement(
                            'option',
                            { value: '0' },
                            'None'
                        ),
                        React.createElement(
                            'option',
                            { value: '1' },
                            'Rare'
                        ),
                        React.createElement(
                            'option',
                            { value: '2' },
                            'Supreme'
                        ),
                        React.createElement(
                            'option',
                            { value: '3' },
                            'Fantastic'
                        )
                    )
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(
                        Input,
                        {
                            label: 'Rune',
                            type: 'select',
                            value: this.state.rune,
                            onChange: (0, _inputWidgets.act_float)('rune')
                        },
                        React.createElement(
                            'option',
                            { value: '0' },
                            'None'
                        ),
                        React.createElement(
                            'option',
                            { value: '0.05' },
                            '5%'
                        ),
                        React.createElement(
                            'option',
                            { value: '0.1' },
                            '10%'
                        )
                    )
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var FarmingInputs = React.createClass({
    displayName: 'FarmingInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore)],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Farming skill', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Nature skill',
                        name: 'nature_skill',
                        value: this.state.nature_skill
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(
                        Input,
                        {
                            type: 'select',
                            label: 'crop difficulty',
                            value: this.state.difficulty,
                            onChange: (0, _inputWidgets.act_float)('difficulty')
                        },
                        React.createElement(
                            'option',
                            { value: '4' },
                            '4 (Potato)'
                        ),
                        React.createElement(
                            'option',
                            { value: '7' },
                            '7 (Cotton)'
                        ),
                        React.createElement(
                            'option',
                            { value: '10' },
                            '10 (Wemp/rye)'
                        ),
                        React.createElement(
                            'option',
                            { value: '15' },
                            '15 (Oat/pumpkin/cucumber)'
                        ),
                        React.createElement(
                            'option',
                            { value: '20' },
                            '20 (Reed/barley/carrots)'
                        ),
                        React.createElement(
                            'option',
                            { value: '30' },
                            '30 (Wheat)'
                        ),
                        React.createElement(
                            'option',
                            { value: '35' },
                            '35 (Cabbage)'
                        ),
                        React.createElement(
                            'option',
                            { value: '40' },
                            '40 (Corn)'
                        ),
                        React.createElement(
                            'option',
                            { value: '45' },
                            '45 (Tomatoes)'
                        ),
                        React.createElement(
                            'option',
                            { value: '55' },
                            '55 (Lettuce)'
                        ),
                        React.createElement(
                            'option',
                            { value: '60' },
                            '60 (Onion/strawberries)'
                        ),
                        React.createElement(
                            'option',
                            { value: '65' },
                            '65 (Peas)'
                        ),
                        React.createElement(
                            'option',
                            { value: '70' },
                            '70 (Garlic)'
                        ),
                        React.createElement(
                            'option',
                            { value: '80' },
                            '80 (Rice)'
                        ),
                        React.createElement(
                            'option',
                            { value: '85' },
                            '85 (Sugar beet)'
                        )
                    )
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Rake ql',
                        name: 'rake_ql',
                        value: this.state.rake_ql
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Rake skill',
                        name: 'rake_skill',
                        value: this.state.rake_skill
                    })
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var DiggingInputs = React.createClass({
    displayName: 'DiggingInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        var s = this.state;
        // Each skill remembers its own value.
        var pickSkill = function pickSkill(evt) {
            var obj = { which: evt.target.value };
            obj['level_' + s.which] = s.skill;
            obj.skill = s['level_' + obj.which] === undefined ? 50 : s['level_' + obj.which];
            _actions2.default.setParam(obj);
        };
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 5 }, React.createElement(Input, { type: 'select', label: 'Show results and hints for', value: s.which, onChange: pickSkill },
                    React.createElement('option', { value: 'digging' }, 'Digging'),
                    React.createElement('option', { value: 'shovel' }, 'Shovel')))
            ),
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.SkillInput, { key: s.which, label: s.which === 'shovel' ? 'Shovel skill' : 'Digging skill', skill: s.skill })),
                React.createElement(Col, { mdOffset: 1, md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Shovel ql', name: 'shovel_ql', value: s.shovel_ql })),
                React.createElement(Col, { mdOffset: 1, md: 3 }, bonusSelect('Tile difficulty', 'difficulty', s.difficulty, [['0', '0 (Dirt)'], ['10', '10 (Sand/moss)'], ['20', '20 (Clay/tundra)'], ['30', '30 (Marsh)'], ['35', '35 (Tar)'], ['40', '40 (Steppe)'], ['flat', 'Flattening/leveling (always 30)']])),
                s.difficulty === 'flat' ? null : React.createElement(Col, { mdOffset: 1, md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Steepest slope', name: 'digging_slope', value: s.digging_slope }))
            ),
            React.createElement(Input, { type: 'submit', value: 'Calculate', label: ' ', labelClassName: 'col-xs-2', wrapperClassName: 'col-xs-2' })
        );
    }
});

var MeditationInputs = React.createClass({
    displayName: 'MeditationInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore)],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Meditating skill', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Rug ql',
                        name: 'rug_ql',
                        value: this.state.rug_ql
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Nature skill',
                        name: 'nature_skill',
                        value: this.state.nature_skill
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(Input, {
                        type: 'number',
                        label: 'Level on path',
                        value: this.state.path_level,
                        onChange: (0, _inputWidgets.act_float)('path_level')
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(Input, {
                        type: 'checkbox',
                        label: 'Has level up cooldown?',
                        value: this.state.medi_cooldown,
                        onChange: function onChange(evt) {
                            return _actions2.default.setParam({ medi_cooldown: !!evt.target.checked });
                        }
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(Input, {
                        type: 'checkbox',
                        label: 'Is special tile?',
                        value: this.state.medi_tile,
                        onChange: function onChange(evt) {
                            return _actions2.default.setParam({ medi_tile: !!evt.target.checked });
                        }
                    })
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var CreationInputs = React.createClass({
    displayName: 'CreationInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Primary skill', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Tool skill (0 if not applicable)',
                        name: 'tool_skill',
                        value: this.state.tool_skill
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Tool ql',
                        name: 'tool_ql',
                        value: this.state.tool_ql
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Item difficulty',
                        name: 'difficulty',
                        value: this.state.difficulty
                    })
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Material ql',
                        name: 'material_ql',
                        value: this.state.material_ql
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Imbue',
                        name: 'imbue',
                        value: this.state.imbue
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Parent skill (0 if not applicable)',
                        name: 'parent_skill',
                        value: this.state.parent_skill
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(
                        Input,
                        {
                            label: 'Tool rarity',
                            type: 'select',
                            value: this.state.tool_rarity,
                            onChange: (0, _inputWidgets.act_float)('tool_rarity')
                        },
                        React.createElement(
                            'option',
                            { value: 0 },
                            'None'
                        ),
                        React.createElement(
                            'option',
                            { value: 1 },
                            'Rare'
                        ),
                        React.createElement(
                            'option',
                            { value: 2 },
                            'Supreme'
                        ),
                        React.createElement(
                            'option',
                            { value: 3 },
                            'Fantastic'
                        )
                    )
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var chopSkills = { wood: 'Woodcutting', saw: 'Saw skill', hatchet: 'Hatchet skill' };
var chopTools = { wood: 'Hatchet / saw QL', saw: 'Saw QL', hatchet: 'Hatchet QL' };

var ChoppingInputs = React.createClass({
    displayName: 'ChoppingInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        var s = this.state;
        // Each skill remembers its own value.
        var pickSkill = function pickSkill(evt) {
            var obj = { which: evt.target.value };
            obj['level_' + s.which] = s.skill;
            obj.skill = s['level_' + obj.which] === undefined ? 50 : s['level_' + obj.which];
            _actions2.default.setParam(obj);
        };
        var woods = { 2: 'Birch/pine', 4: 'Maple', 5: 'Cedar/fir', 12: 'Chestnut/linden', 15: 'Walnut', 18: 'Willow', 20: 'Oak' };
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 5 }, React.createElement(Input, { type: 'select', label: 'Show results and hints for', value: s.which, onChange: pickSkill },
                    React.createElement('option', { value: 'wood' }, 'Woodcutting'),
                    React.createElement('option', { value: 'saw' }, 'Saw'),
                    React.createElement('option', { value: 'hatchet' }, 'Hatchet')))
            ),
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.SkillInput, { key: s.which, label: chopSkills[s.which], skill: s.skill })),
                React.createElement(Col, { mdOffset: 1, md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: chopTools[s.which], name: 'tool_ql', value: s.tool_ql })),
                React.createElement(Col, { mdOffset: 1, md: 3 }, bonusSelect('Wood (difficulty)', 'difficulty', this.state.difficulty, Object.keys(woods).map(function (d) {
                    return [d, woods[d] + ' (' + d + ')'];
                }), true)),
                s.which === 'hatchet' ? React.createElement(Col, { mdOffset: 1, md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Axes (0 = ignore)', name: 'axes', value: s.axes })) : null
            ),
            React.createElement(Input, { type: 'submit', value: 'Calculate', label: ' ', labelClassName: 'col-xs-2', wrapperClassName: 'col-xs-2' })
        );
    }
});

var KindlingInputs = React.createClass({
    displayName: 'KindlingInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        var s = this.state;
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.SkillInput, { label: 'Woodcutting', skill: s.skill })),
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Alcohol level (0\u2013100)', name: 'alcohol', value: s.alcohol })),
                React.createElement(Col, { md: 4 }, bonusSelect('Tool', 'tool', s.tool, [['axe', 'axe (small, medium or huge)'], ['other', 'hatchet, saw or knife']])),
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Tool QL', name: 'tool_ql', value: s.tool_ql })),
                s.tool === 'other' ? React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Tool skill', name: 'tool_skill', value: s.tool_skill })) : null
            ),
            React.createElement('p', { className: 'text-muted' }, 'Make kindling from logs, wood scrap or planks (planks only with a carving knife). Any kind of wood works. One kindling takes 1.5 kg, so scrap combined into one big piece lasts longer than a log. Branches train Carpentry instead of Woodcutting.'),
            React.createElement('p', { className: 'text-muted' }, 'Alcohol level shown when you drink: \u201ctipsy\u201d from 10, \u201cgetting drunk\u201d from 20, \u201cdrunk\u201d from 30, \u201creally really drunk\u201d from 60. It drops by 1 every 20 seconds.'),
            React.createElement(Input, { type: 'submit', value: 'Calculate', label: ' ', labelClassName: 'col-xs-2', wrapperClassName: 'col-xs-2' })
        );
    }
});

var ReedPenInputs = React.createClass({
    displayName: 'ReedPenInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        var s = this.state;
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.SkillInput, { label: 'Carving knife', skill: s.skill })),
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Alcohol level (0\u2013100)', name: 'alcohol', value: s.alcohol })),
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Knife QL', name: 'tool_ql', value: s.tool_ql }))
            ),
            React.createElement('p', { className: 'text-muted' }, 'Use a carving knife on reed plants. Alcohol level shown when you drink: \u201ctipsy\u201d from 10, \u201cgetting drunk\u201d from 20, \u201cdrunk\u201d from 30, \u201creally really drunk\u201d from 60. It drops by 1 every 20 seconds.'),
            React.createElement(Input, { type: 'submit', value: 'Calculate', label: ' ', labelClassName: 'col-xs-2', wrapperClassName: 'col-xs-2' })
        );
    }
});

// Quick to make in bulk, by difficulty. Items marked \u2020 can be created at a high QL.
var repairNames = {
    '1': 'mallet\u2020, butchering knife', '5': 'horseshoe, cloth glove, leather belt', '10': 'carving knife\u2020, hammer, rake', '15': 'quiver, grooming brush',
    '20': 'satchel, water skin, pliers', '25': 'sickle, metal brush, leather sleeve', '30': 'saddle seat, leather jacket', '35': 'plate sabaton, chain coif',
    '40': 'backpack, ring', '45': 'meditation rug, plate leggings, chain sleeve', '50': 'chain pants, breast plate',
    '60': 'large saddle seat', '65': 'fine meditation rug, chain jacket',
    '80': 'beautiful meditation rug', '95': 'exquisite meditation rug'
};

// Activities that train Body stamina: kind + difficulty, the same keys as in the worker.
var staminaNames = {
    mine1: 'Mining: surface rock, tunneling', mine2: 'Mining: cave rock, zinc', mine3: 'Mining: iron', mine10: 'Mining: tin', mine20: 'Mining: copper, slate, lead', mine30: 'Mining: rock salt', mine35: 'Mining: silver',
    mine40: 'Mining: gold, marble, reinforced wall', mine45: 'Mining: sandstone',
    dig0: 'Digging: dirt', dig10: 'Digging: sand, moss', dig20: 'Digging: clay, tundra', dig30: 'Digging: marsh', dig35: 'Digging: tar', dig40: 'Digging: steppe', flat30: 'Flattening, leveling', pave40: 'Removing pavement',
    log2: 'Chopping up logs: birch, pine', log4: 'Chopping up logs: maple', log5: 'Chopping up logs: cedar, fir', log12: 'Chopping up logs: chestnut, linden', log15: 'Chopping up logs: walnut', log18: 'Chopping up logs: willow', log20: 'Chopping up logs: oak',
    fell2: 'Cutting down trees: very old', fell6: 'Cutting down trees: old', fell10: 'Cutting down trees: mature', fell14: 'Cutting down trees: young',
    kind1: 'Making kindling', mill5: 'Milling: flour', mill10: 'Milling: spices', mill15: 'Milling: cornflour, breadcrumbs', mill25: 'Milling: cocoa', mill50: 'Milling: salt from rock salt'
};

var StaminaInputs = React.createClass({
    displayName: 'StaminaInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        var s = this.state;
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.SkillInput, { label: 'Body stamina', skill: s.skill })),
                React.createElement(Col, { md: 5 }, bonusSelect('Activity (difficulty)', 'activity', s.activity, Object.keys(staminaNames).map(function (k) {
                    return [k, staminaNames[k] + ' (' + (/^dig/.test(k) ? +k.slice(3) + 1 + ' + slope / 5' : k.replace(/^[a-z]+/, '')) + ')'];
                }))),
                /^dig/.test(s.activity) ? React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Steepest slope', name: 'digging_slope', value: s.digging_slope })) : null
            ),
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Digging skill', name: 'digging', value: s.digging })),
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Milling skill', name: 'milling', value: s.milling })),
                React.createElement(Col, { md: 3 }, React.createElement(_inputWidgets.FloatInput, { label: 'Alcohol level (0\u2013100)', name: 'alcohol', value: s.alcohol }))
            ),
            React.createElement('p', { className: 'text-muted' }, 'Body stamina has its own roll with every Mining, Digging, Woodcutting and Milling roll. Only the difficulty matters: tool QL, runes, enchants and bonuses do not change it. ' +
                'Digging skill limits the slope you can dig, Milling skill gives extra rolls when grinding rock salt, and alcohol raises the difficulty of kindling and milling only.'),
            React.createElement(Input, { type: 'submit', value: 'Calculate', label: ' ', labelClassName: 'col-xs-2', wrapperClassName: 'col-xs-2' })
        );
    }
});

exports.renderStamina = function renderStamina(hint) {
    var range = function range(a) {
        var x = +a[0].toFixed(1), y = +a[1].toFixed(1);
        return x === y ? String(x) : x + '\u2013' + y;
    };
    var cells = function cells(tag, list) {
        return list.map(function (t, i) { return React.createElement(tag, { key: i }, t); });
    };
    var good = hint.speed >= 0.95;
    return React.createElement(
        'div',
        { id: 'hint' },
        React.createElement('div', { className: 'alert alert-' + (good ? 'success' : 'warning') },
            React.createElement('strong', null, 'Best difficulty at this Body stamina: ' + range([hint.from, hint.to])), ' (skillgain approx. ' + Math.round(hint.best) + '%). ' +
            'Your choice: difficulty ' + range([hint.difficulty, hint.difficulty]) + ', skillgain approx. ' + Math.round(hint.now) + '%, ' + Math.round(100 * hint.speed) + '% of the best speed.' +
            (hint.tooSteep ? ' Your Digging skill allows slopes up to ' + hint.tooSteep + '.' : '')),
        React.createElement('p', null, React.createElement('strong', null, 'What to do at this Body stamina'), ', best first. Speed is the skillgain for the same time spent, compared with the best activity. Digging is shown with the best slopes your Digging skill allows.'),
        React.createElement('table', { className: 'table table-condensed', id: 'activities' },
            React.createElement('thead', null, React.createElement('tr', null, cells('th', ['Activity', 'Slope', 'Difficulty', 'Skillgain per roll', 'Speed']))),
            React.createElement('tbody', null, hint.rows.map(function (r) {
                return React.createElement('tr', { key: r.key, className: r.key === hint.activity ? 'info' : '' },
                    cells('td', [staminaNames[r.key], r.slope ? range(r.slope) : '', range(r.difficulty), Math.round(r.gain) + '%', Math.round(100 * r.speed / hint.fastest) + '%']));
            }))),
        React.createElement('p', { className: 'text-muted' }, 'Kindling and milling count only a third of the action time. Grinding rock salt gives 2 to 4 rolls per action, depending on Milling. Speed assumes that a longer action gives proportionally more skillgain.')
    );
};

var RepairingInputs = React.createClass({
    displayName: 'RepairingInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        var s = this.state;
        var items = Object.keys(repairNames).map(function (k) {
            return [k, k + ' \u2013 ' + repairNames[k]];
        }).concat([['custom', 'other item (enter its difficulty)']]);
        var metals = [['1', 'iron, silver, brass or not metal'], ['1.1', 'lead (+10% time)'], ['1.075', 'copper (+7.5%)'], ['1.05', 'zinc, gold (+5%)'], ['1.025', 'tin (+2.5%)'],
            ['0.975', 'steel, bronze (\u22122.5%)'], ['0.95', 'glimmersteel, seryll (\u22125%)'], ['0.9', 'adamantine (\u221210%)']];
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.SkillInput, { label: 'Repairing', skill: s.skill })),
                React.createElement(Col, { md: 5 }, bonusSelect('Item (difficulty)', 'item', s.item, items)),
                s.item === 'custom' ? React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Difficulty', name: 'difficulty', value: s.difficulty })) : null
            ),
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Damage', name: 'damage', value: s.damage })),
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Item QL', name: 'item_ql', value: s.item_ql })),
                React.createElement(Col, { md: 3 }, bonusSelect('Material', 'metal', s.metal, metals, true))
            ),
            React.createElement('p', { className: 'text-muted' }, 'Repairing gives one skill roll every second, except the first. The harder the item is for your skill, the longer the same damage takes to repair, so it gives more rolls.'),
            React.createElement(Input, { type: 'submit', value: 'Calculate', label: ' ', labelClassName: 'col-xs-2', wrapperClassName: 'col-xs-2' })
        );
    }
});

// Items worth keeping; "difficulty x weight factor" for the heavy ones.
var lossNames = {
    '1': 'mallet, butchering knife, needle', '5': 'bucket, horseshoe, short bow', '7': 'file, leather knife, awl, scissors, stone chisel', '10': 'carving knife, hammer, rake, short sword, chest',
    '11': 'hatchet, small axe, small maul', '15': 'large axe, medium maul, bridle, grooming brush, quiver', '20': 'pickaxe, shovel, saw, long bow, satchel', '25': 'sickle, great helm, metal brush',
    '30': 'longsword, large maul, saddle, plate gauntlet, chain boot, sailing boat', '30x2': 'large cart, creature / ship transporter', '35': 'huge axe, plate sabaton, chain coif, toolbelt',
    '40': 'two handed sword, plate vambrace, chain gauntlet, backpack, ring', '40x3': 'corbita', '45': 'plate leggings, chain sleeve, meditation rug, studded leather jacket',
    '50': 'breast plate, chain pants, drake glove / pants / sleeve, scale pants', '50x3': 'cog, kiln', '55': 'drake boot, triangular sail', '60': 'large saddle, drake cap, chain barding', '60x3': 'knarr',
    '65': 'chain jacket, scale jacket, square sail, fine meditation rug', '65x3': 'smelter', '70': 'drake jacket', '70x2': 'wagon', '70x3': 'caravel', '80': 'beautiful meditation rug', '95': 'exquisite meditation rug, cavalier helmet'
};

var RepairLossInputs = React.createClass({
    displayName: 'RepairLossInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        var s = this.state;
        var items = Object.keys(lossNames).sort(function (a, b) { return parseInt(a, 10) - parseInt(b, 10); }).map(function (k) {
            return [k, parseInt(k, 10) + ' \u2013 ' + lossNames[k]];
        }).concat([['custom', 'other item (enter its difficulty)']]);
        var metals = [['1', 'iron, silver, brass or not metal'], ['1.1', 'lead (+10% time)'], ['1.075', 'copper (+7.5%)'], ['1.05', 'zinc, gold (+5%)'], ['1.025', 'tin (+2.5%)'],
            ['0.975', 'steel, bronze (\u22122.5%)'], ['0.95', 'glimmersteel, seryll (\u22125%)'], ['0.9', 'adamantine (\u221210%)']];
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.SkillInput, { label: 'Repairing', skill: s.skill })),
                React.createElement(Col, { md: 5 }, bonusSelect('Item (difficulty)', 'item', s.item, items)),
                s.item === 'custom' ? React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Difficulty', name: 'difficulty', value: s.difficulty })) : null
            ),
            React.createElement(
                Row,
                null,
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Damage', name: 'damage', value: s.damage })),
                React.createElement(Col, { md: 2 }, React.createElement(_inputWidgets.FloatInput, { label: 'Item QL', name: 'item_ql', value: s.item_ql })),
                React.createElement(Col, { md: 3 }, bonusSelect('Material', 'metal', s.metal, metals, true)),
                React.createElement(Col, { md: 2 }, bonusSelect('Rarity', 'rarity', s.rarity, [['0', 'none'], ['1', 'rare'], ['2', 'supreme'], ['3', 'fantastic']], true)),
                React.createElement(Col, { md: 3 }, bonusSelect('Rune: \u201creduce the quality change when repairing\u201d', 'rune_repair', s.rune_repair, [['0', 'none / other rune'], ['5', '5%'], ['10', '10%']], true))
            ),
            React.createElement('p', { className: 'text-muted' }, 'Every second of the repair makes one Repairing roll. A better result means less QL lost. Material and weight only change how long the repair takes, so they hardly matter here.'),
            React.createElement(Input, { type: 'submit', value: 'Calculate', label: ' ', labelClassName: 'col-xs-2', wrapperClassName: 'col-xs-2' })
        );
    }
});

exports.renderLoss = function renderLoss(hint) {
    var fixed = function fixed(x) {
        return x < 0.1 ? x.toFixed(3) : x < 10 ? x.toFixed(2) : x.toFixed(1);
    };
    var labels = { skill: 'Repairing skill', damage: 'Damage', ql: 'Item QL', rarity: 'Rarity', rune: 'Rune' };
    var rarity = ['none', 'rare', 'supreme', 'fantastic'];
    return React.createElement(
        'div',
        { id: 'hint' },
        React.createElement('p', null, React.createElement('strong', null, 'This repair: '), 'loses ' + fixed(hint.loss) + ' QL on average, from ' + hint.ql.toFixed(2) + ' to ' + (hint.ql - hint.loss).toFixed(2) +
            '. It takes about ' + hint.seconds + (hint.seconds === 1 ? ' second.' : ' seconds.')),
        React.createElement('p', null, React.createElement('strong', null, 'Ten such repairs in a row: '), 'QL ' + hint.after10.toFixed(2) + '.'),
        React.createElement('p', null, React.createElement('strong', null, 'What changes the loss'), ' (QL lost on average when only this one thing is different):'),
        React.createElement('table', { className: 'table table-condensed', id: 'losses' },
            React.createElement('tbody', null, Object.keys(labels).map(function (k) {
                return React.createElement('tr', { key: k }, React.createElement('th', null, labels[k]), React.createElement('td', null, hint.rows[k].map(function (r, i) {
                    var name = k === 'rarity' ? rarity[r.value] : k === 'rune' ? (r.value === 1 ? 'none' : Math.round(100 - 100 * r.value) + '%') : r.value;
                    return React.createElement('span', { key: i, style: { display: 'inline-block', marginRight: 14, fontWeight: r.now ? 'bold' : 'normal' } }, name + ' \u2192 ' + fixed(r.loss));
                })));
            }))),
        React.createElement('p', { className: 'text-muted' }, 'Let the repair finish: stopping and starting again costs more QL, because the loss per second is highest at the start.')
    );
};

exports.renderRepair = function renderRepair(hint) {
    var cell = function cell(tag, text, key) {
        return React.createElement(tag, { key: key }, text);
    };
    var fixed = function fixed(x) {
        return x < 10 ? x.toFixed(1) : String(Math.round(x));
    };
    var mine = hint.mine;
    return React.createElement(
        'div',
        { id: 'hint' },
        React.createElement('p', null, React.createElement('strong', null, 'This repair: '), 'about ' + mine.seconds + (mine.seconds === 1 ? ' second, ' : ' seconds, ') + mine.rolls + (mine.rolls === 1 ? ' roll, ' : ' rolls, ') +
            fixed(mine.total) + ' of them in the skillgain range.'),
        React.createElement('p', { id: 'by-ql' }, React.createElement('strong', null, 'Item QL: '), 'it does not change the skillgain per roll, only the number of rolls for the same damage. This item: ' +
            hint.byQl.map(function (r) { return 'QL ' + r.ql + ' \u2192 ' + r.rolls; }).join(', ') + ' rolls.'),
        React.createElement('p', null, React.createElement('strong', null, 'What to repair at this skill'), ', for the same damage and QL. The items at the top give the most skillgain from one repair. ' +
            'Skillgain per roll shows how good each second is; items marked * are within 5 points of the best (' + Math.round(hint.best) + '%).'),
        React.createElement('table', { className: 'table table-condensed', id: 'repairs' },
            React.createElement('thead', null, React.createElement('tr', null, ['Item', 'Difficulty', 'Skillgain per roll', 'Rolls', 'Skillgain rolls per repair'].map(function (t) { return cell('th', t, t); }))),
            React.createElement('tbody', null, hint.rows.map(function (r) {
                return React.createElement('tr', { key: r.key, className: r.key === hint.item ? 'info' : '' }, [
                    repairNames[r.key], r.difficulty, Math.round(r.gain) + '%' + (r.gain >= hint.best - 5 ? ' *' : ''), r.rolls, fixed(r.total)
                ].map(function (t, i) { return cell('td', t, i); }));
            }))),
        React.createElement('p', { className: 'text-muted' }, '\u2020 Can be created at a high QL. The other items are created at no more than 1/5 of your crafting skill, for example QL 18 at skill 90. The table assumes iron or a non-metal item. Each repair lowers the QL of the item.')
    );
};

var WoodcuttingQLInputs = React.createClass({
    displayName: 'WoodcuttingQLInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Woodcutting', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Tool skill (hatchet/saw)',
                        name: 'hatchet_skill',
                        value: this.state.hatchet_skill
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Tool ql (hatchet/saw)',
                        name: 'hatchet_ql',
                        value: this.state.hatchet_ql
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Difficulty (15 - tree age)',
                        name: 'difficulty',
                        value: this.state.difficulty
                    })
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Imbue',
                        name: 'imbue',
                        value: this.state.imbue
                    })
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var ImpingInputs = React.createClass({
    displayName: 'ImpingInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Skill', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Target ql',
                        name: 'target_ql',
                        value: this.state.target_ql
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Tool ql',
                        name: 'tool_ql',
                        value: this.state.tool_ql
                    })
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Tool skill (0 if not applicable)',
                        name: 'tool_skill',
                        value: this.state.tool_skill
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Parent skill (0 if not applicable)',
                        name: 'parent_skill',
                        value: this.state.parent_skill
                    })
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var FiletingInputs = React.createClass({
    displayName: 'FiletingInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Butchering skill', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Difficulty = meat damage',
                        name: 'difficulty',
                        value: this.state.difficulty
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Knife ql',
                        name: 'knife_ql',
                        value: this.state.knife_ql
                    })
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Skill of the knife used (butchering / carving)',
                        name: 'knife_skill',
                        value: this.state.knife_skill
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Knives parent skill',
                        name: 'knives_skill',
                        value: this.state.knives_skill
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Cooking skill',
                        name: 'cooking_skill',
                        value: this.state.cooking_skill
                    })
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var ForestryInputs = React.createClass({
    displayName: 'ForestryInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Forestry skill', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Sickle skill',
                        name: 'sickle_skill',
                        value: this.state.sickle_skill
                    })
                ),
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Sickle ql',
                        name: 'sickle_ql',
                        value: this.state.sickle_ql
                    })
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var ShearingInputs = React.createClass({
    displayName: 'ShearingInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Animal Husbandry skill', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Scissors ql',
                        name: 'scissor_ql',
                        value: this.state.scissor_ql
                    })
                ),
				React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(
                        Input,
                        {
                            label: 'Age',
                            type: 'select',
                            value: this.state.sheepAge,
                            onChange: (0, _inputWidgets.act_float)('sheepAge')
                        },
                        React.createElement(
                            'option',
                            { value: '2' },
                            'Young'
                        ),
                        React.createElement(
                            'option',
                            { value: '7' },
                            'Adolescent'
                        ),
                        React.createElement(
                            'option',
                            { value: '11' },
                            'Mature'
                        ),
                        React.createElement(
                            'option',
                            { value: '29' },
                            'Aged'
                        ),
                        React.createElement(
                            'option',
                            { value: '39' },
                            'Old'
                        ),
                        React.createElement(
                            'option',
                            { value: '42' },
                            'Venerable'
                        )
                    )
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var TamingInputs = React.createClass({
    displayName: 'TamingInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Taming skill', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Soul strength',
                        name: 'soul',
                        value: this.state.soul
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(
                        Input,
                        {
                            type: 'select',
                            label: 'Mob (sorted by cr)',
                            value: this.state.target,
                            onChange: function onChange(evt) {
                                return _actions2.default.setParam({ target: evt.target.value });
                            }
                        },
                        React.createElement(
                            'option',
                            { value: 'Hen' },
                            'Hen'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Lamb' },
                            'Lamb'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Chicken' },
                            'Chicken'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Foal' },
                            'Foal'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Calf' },
                            'Calf'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Kid' },
                            'Kid'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Sheep' },
                            'Sheep'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Pheasant' },
                            'Pheasant'
                        ),
                        React.createElement(
                            'option',
                            { value: 'SealCub' },
                            'SealCub'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Rooster' },
                            'Rooster'
                        ),
                        React.createElement(
                            'option',
                            { value: 'BrownCow' },
                            'BrownCow'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Pig' },
                            'Pig'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Deer' },
                            'Deer'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Bison' },
                            'Bison'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Bull' },
                            'Bull'
                        ),
                        React.createElement(
                            'option',
                            { value: 'SpawnUttacha' },
                            'SpawnUttacha'
                        ),
                        React.createElement(
                            'option',
                            { value: 'RatLarge' },
                            'RatLarge'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Seal' },
                            'Seal'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Skeleton' },
                            'Skeleton'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Dog' },
                            'Dog'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GuardSpiritGoodLenient' },
                            'GuardSpiritGoodLenient'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GuardSpiritEvilLenient' },
                            'GuardSpiritEvilLenient'
                        ),
                        React.createElement(
                            'option',
                            { value: 'CatWild' },
                            'CatWild'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Ram' },
                            'Ram'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Crab' },
                            'Crab'
                        ),
                        React.createElement(
                            'option',
                            { value: 'BlackWolf' },
                            'BlackWolf'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GuardSpiritAble' },
                            'GuardSpiritAble'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Horse' },
                            'Horse'
                        ),
                        React.createElement(
                            'option',
                            { value: 'LionMountain' },
                            'LionMountain'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Zombie' },
                            'Zombie'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Goblin' },
                            'Goblin'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Worg' },
                            'Worg'
                        ),
                        React.createElement(
                            'option',
                            { value: 'SonOfNogump' },
                            'SonOfNogump'
                        ),
                        React.createElement(
                            'option',
                            { value: 'BearBrown' },
                            'BearBrown'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GuardTough' },
                            'GuardTough'
                        ),
                        React.createElement(
                            'option',
                            { value: 'BearBlack' },
                            'BearBlack'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Tortoise' },
                            'Tortoise'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Wraith' },
                            'Wraith'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Anadonda' },
                            'Anadonda'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DeathCrawlerMinion' },
                            'DeathCrawlerMinion'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GorillaMagranon' },
                            'GorillaMagranon'
                        ),
                        React.createElement(
                            'option',
                            { value: 'CaveBug' },
                            'CaveBug'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Scorpion' },
                            'Scorpion'
                        ),
                        React.createElement(
                            'option',
                            { value: 'BoarFo' },
                            'BoarFo'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Octopus' },
                            'Octopus'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Dolphin' },
                            'Dolphin'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Spider' },
                            'Spider'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Troll' },
                            'Troll'
                        ),
                        React.createElement(
                            'option',
                            { value: 'SharkHuge' },
                            'SharkHuge'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GuardBrutal' },
                            'GuardBrutal'
                        ),
                        React.createElement(
                            'option',
                            { value: 'LavaSpider' },
                            'LavaSpider'
                        ),
                        React.createElement(
                            'option',
                            { value: 'HyenaLabila' },
                            'HyenaLabila'
                        ),
                        React.createElement(
                            'option',
                            { value: 'BlueWhale' },
                            'BlueWhale'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DemonSol' },
                            'DemonSol'
                        ),
                        React.createElement(
                            'option',
                            { value: 'EagleSpirit' },
                            'EagleSpirit'
                        ),
                        React.createElement(
                            'option',
                            { value: 'EasterBunny' },
                            'EasterBunny'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Unicorn' },
                            'Unicorn'
                        ),
                        React.createElement(
                            'option',
                            { value: 'HellHound' },
                            'HellHound'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Crocodile' },
                            'Crocodile'
                        ),
                        React.createElement(
                            'option',
                            { value: 'HellHorse' },
                            'HellHorse'
                        ),
                        React.createElement(
                            'option',
                            { value: 'HellScorpion' },
                            'HellScorpion'
                        ),
                        React.createElement(
                            'option',
                            { value: 'LavaCreature' },
                            'LavaCreature'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DrakeSpirit' },
                            'DrakeSpirit'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GuardDecent' },
                            'GuardDecent'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GuardLenient' },
                            'GuardLenient'
                        ),
                        React.createElement(
                            'option',
                            { value: 'MagranonJuggernaut' },
                            'MagranonJuggernaut'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GuardAble' },
                            'GuardAble'
                        ),
                        React.createElement(
                            'option',
                            { value: 'IncarnationLibila' },
                            'IncarnationLibila'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GoblinLeader' },
                            'GoblinLeader'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DrakeWhite' },
                            'DrakeWhite'
                        ),
                        React.createElement(
                            'option',
                            { value: 'TrollKing' },
                            'TrollKing'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DrakeRed' },
                            'DrakeRed'
                        ),
                        React.createElement(
                            'option',
                            { value: 'ManifestationFo' },
                            'ManifestationFo'
                        ),
                        React.createElement(
                            'option',
                            { value: 'ForestGiant' },
                            'ForestGiant'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Cyclops' },
                            'Cyclops'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DrakeGreen' },
                            'DrakeGreen'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DrakeBlack' },
                            'DrakeBlack'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DrakeBlue' },
                            'DrakeBlue'
                        ),
                        React.createElement(
                            'option',
                            { value: 'AvengerOfLight' },
                            'AvengerOfLight'
                        ),
                        React.createElement(
                            'option',
                            { value: 'SeaSerpent' },
                            'SeaSerpent'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DragonGreen' },
                            'DragonGreen'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DragonRed' },
                            'DragonRed'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DragonBlue' },
                            'DragonBlue'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Salesman' },
                            'Salesman'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DragonWhite' },
                            'DragonWhite'
                        ),
                        React.createElement(
                            'option',
                            { value: 'DragonBlack' },
                            'DragonBlack'
                        ),
                        React.createElement(
                            'option',
                            { value: 'EpiphanyVynora' },
                            'EpiphanyVynora'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Bartender' },
                            'Bartender'
                        ),
                        React.createElement(
                            'option',
                            { value: 'KingCobra' },
                            'KingCobra'
                        ),
                        React.createElement(
                            'option',
                            { value: 'LadyLake' },
                            'LadyLake'
                        ),
                        React.createElement(
                            'option',
                            { value: 'SantaClaus' },
                            'SantaClaus'
                        ),
                        React.createElement(
                            'option',
                            { value: 'Guide' },
                            'Guide'
                        ),
                        React.createElement(
                            'option',
                            { value: 'GuideHots' },
                            'GuideHots'
                        ),
                        React.createElement(
                            'option',
                            { value: 'EvilSanta' },
                            'EvilSanta'
                        )
                    )
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(
                        Input,
                        {
                            label: 'Modifier',
                            type: 'select',
                            value: this.state.modifier,
                            onChange: (0, _inputWidgets.act_float)('modifier')
                        },
                        React.createElement(
                            'option',
                            { value: '1' },
                            'None'
                        ),
                        React.createElement(
                            'option',
                            { value: '1.6' },
                            'Fierce'
                        ),
                        React.createElement(
                            'option',
                            { value: '2' },
                            'Raging'
                        ),
                        React.createElement(
                            'option',
                            { value: '1.3' },
                            'Angry/Hardened'
                        ),
                        React.createElement(
                            'option',
                            { value: '0.5' },
                            'Slow/Diseased'
                        ),
                        React.createElement(
                            'option',
                            { value: '3' },
                            'Greenish'
                        ),
                        React.createElement(
                            'option',
                            { value: '6' },
                            'Champion'
                        )
                    )
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(
                        Input,
                        {
                            label: 'Age',
                            type: 'select',
                            value: this.state.age,
                            onChange: (0, _inputWidgets.act_float)('age')
                        },
                        React.createElement(
                            'option',
                            { value: '0.9' },
                            'Young'
                        ),
                        React.createElement(
                            'option',
                            { value: '1' },
                            'Adolescent'
                        ),
                        React.createElement(
                            'option',
                            { value: '1.1' },
                            'Mature'
                        ),
                        React.createElement(
                            'option',
                            { value: '1.2' },
                            'Aged'
                        ),
                        React.createElement(
                            'option',
                            { value: '1.3' },
                            'Old'
                        ),
                        React.createElement(
                            'option',
                            { value: '1.4' },
                            'Venerable'
                        )
                    )
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(Input, {
                        type: 'checkbox',
                        label: 'Is Fo?',
                        value: this.state.is_fo,
                        onChange: function onChange(evt) {
                            return _actions2.default.setParam({ is_fo: !!evt.target.checked });
                        }
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(Input, {
                        type: 'checkbox',
                        label: 'Is HOTS?',
                        value: this.state.is_hots,
                        onChange: function onChange(evt) {
                            _actions2.default.setParam({ is_hots: !!evt.target.checked });
                        }
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(Input, {
                        type: 'checkbox',
                        label: 'Is already tamed?',
                        value: this.state.is_tamed,
                        onChange: function onChange(evt) {
                            _actions2.default.setParam({ is_tamed: !!evt.target.checked });
                        }
                    })
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var SmithingQLInputs = React.createClass({
    displayName: 'SmithingQLInputs',

    mixins: [_reflux2.default.connect(_stores.paramsStore), _reactAddonsPureRenderMixin2.default],

    onSubmit: function onSubmit(evt) {
        _actions2.default.recalc();
        evt.preventDefault();
    },
    render: function render() {
        return React.createElement(
            'form',
            { onSubmit: this.onSubmit },
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.SkillInput, { label: 'Skill', skill: this.state.skill })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Starting ql',
                        name: 'start_ql',
                        value: this.state.start_ql
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Target ql',
                        name: 'target_ql',
                        value: this.state.target_ql
                    })
                ),
                React.createElement(
                    Col,
                    { mdOffset: 1, md: 2 },
                    React.createElement(
                        Input,
                        {
                            label: 'Target rarity',
                            type: 'select',
                            value: this.state.target_rarity,
                            onChange: (0, _inputWidgets.act_float)('target_rarity')
                        },
                        React.createElement(
                            'option',
                            { value: '0' },
                            'None'
                        ),
                        React.createElement(
                            'option',
                            { value: '1' },
                            'Rare'
                        ),
                        React.createElement(
                            'option',
                            { value: '2' },
                            'Supreme'
                        ),
                        React.createElement(
                            'option',
                            { value: '3' },
                            'Fantastic'
                        )
                    )
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Pelt ql',
                        name: 'pelt_ql',
                        value: this.state.pelt_ql
                    })
                ),
                React.createElement(
                    Col,
                    { md: 2, mdOffset: 1 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Pelt imbue',
                        name: 'pelt_imbue',
                        value: this.state.pelt_imbue
                    })
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Lump ql',
                        name: 'lump_ql',
                        value: this.state.lump_ql
                    })
                ),
                React.createElement(
                    Col,
                    { md: 2, mdOffset: 1 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Lump imbue',
                        name: 'lump_imbue',
                        value: this.state.lump_imbue
                    })
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Whetstone ql',
                        name: 'whetstone_ql',
                        value: this.state.whetstone_ql
                    })
                ),
                React.createElement(
                    Col,
                    { md: 2, mdOffset: 1 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Whetstone imbue',
                        name: 'whetstone_imbue',
                        value: this.state.whetstone_imbue
                    })
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Hammer ql',
                        name: 'hammer_ql',
                        value: this.state.hammer_ql
                    })
                ),
                React.createElement(
                    Col,
                    { md: 2, mdOffset: 1 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Hammer imbue',
                        name: 'hammer_imbue',
                        value: this.state.hammer_imbue
                    })
                ),
                React.createElement(
                    Col,
                    { md: 2, mdOffset: 1 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Hammer skill',
                        name: 'hammer_skill',
                        value: this.state.hammer_skill
                    })
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 2 },
                    React.createElement(_inputWidgets.FloatInput, {
                        label: 'Parent smithing skill',
                        name: 'parent_skill',
                        value: this.state.parent_skill
                    })
                ),
                React.createElement(
                    Col,
                    { md: 2, mdOffset: 1 },
                    React.createElement(Input, {
                        type: 'checkbox',
                        label: 'Weapon / shield / armor / horse gear',
                        value: this.state.is_double,
                        onChange: function onChange(evt) {
                            return _actions2.default.setParam({ is_double: !!evt.target.checked });
                        }
                    })
                ),
                React.createElement(
                    Col,
                    { md: 2, mdOffset: 1 },
                    React.createElement(Input, {
                        type: 'checkbox',
                        label: 'Using title? Only for armor and horse gear',
                        value: this.state.use_title,
                        onChange: function onChange(evt) {
                            return _actions2.default.setParam({ use_title: !!evt.target.checked });
                        }
                    })
                )
            ),
            React.createElement(Input, {
                type: 'submit',
                value: 'Calculate',
                label: ' ',
                labelClassName: 'col-xs-2',
                wrapperClassName: 'col-xs-2'
            })
        );
    }
});

var Inputs = React.createClass({
    displayName: 'Inputs',

    mixins: [_reactAddonsPureRenderMixin2.default],
    render: function render() {
        var input = {
            fixed: React.createElement(FixedInputs, null),
            mining: React.createElement(MiningInputs, null),
            farming: React.createElement(FarmingInputs, null),
            digging: React.createElement(DiggingInputs, null),
            meditation: React.createElement(MeditationInputs, null),
            mining_ql: React.createElement(MiningQLInputs, null),
            creation: React.createElement(CreationInputs, null),
            chopping: React.createElement(ChoppingInputs, null),
            kindling: React.createElement(KindlingInputs, null),
            reed_pen: React.createElement(ReedPenInputs, null),
            stamina: React.createElement(StaminaInputs, null),
            repairing: React.createElement(RepairingInputs, null),
            repair_loss: React.createElement(RepairLossInputs, null),
            woodcutting_ql: React.createElement(WoodcuttingQLInputs, null),
            imping: React.createElement(ImpingInputs, null),
            smithing_ql: React.createElement(SmithingQLInputs, null),
            taming: React.createElement(TamingInputs, null),
            fileting: React.createElement(FiletingInputs, null),
            forestry: React.createElement(ForestryInputs, null),
			shearing: React.createElement(ShearingInputs, null)
        }[this.props.kind];
        return input;
    }
});

exports.default = Inputs;

},{"./actions":22,"./inputWidgets":24,"./stores":28,"react-addons-pure-render-mixin":2,"reflux":19}],26:[function(require,module,exports){
'use strict';

var _reflux = require('reflux');

var _reflux2 = _interopRequireDefault(_reflux);

var _reactAddonsPureRenderMixin = require('react-addons-pure-render-mixin');

var _reactAddonsPureRenderMixin2 = _interopRequireDefault(_reactAddonsPureRenderMixin);

var _graph = require('./graph');

var _graph2 = _interopRequireDefault(_graph);

var _actions = require('./actions');

var _actions2 = _interopRequireDefault(_actions);

var _stores = require('./stores');

var _inputWidgets = require('./inputWidgets');

var _stats = require('./stats');

var _stats2 = _interopRequireDefault(_stats);

var _inputs = require('./inputs');

var _inputs2 = _interopRequireDefault(_inputs);

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }

var React = window.React;
var ReactDOM = window.ReactDOM;
var _window$ReactBootstra = window.ReactBootstrap,
    Grid = _window$ReactBootstra.Grid,
    Row = _window$ReactBootstra.Row,
    Col = _window$ReactBootstra.Col,
    Input = _window$ReactBootstra.Input,
    ProgressBar = _window$ReactBootstra.ProgressBar;


function num1(v) {
    return String(Math.round(Math.abs(v) * 10) / 10);
}

// Range "from-to"; a single number when both ends are equal.
function span1(a, b) {
    var x = Math.min(Math.abs(a), Math.abs(b)), y = Math.max(Math.abs(a), Math.abs(b));
    return num1(x) === num1(y) ? num1(x) : num1(x) + '\u2013' + num1(y);
}
function aheadText(d) {
    var a = Math.round(d.aheadFrom), b = Math.round(d.aheadTo);
    var what = d.links > 0 ? 'the difficulty with links (+' + d.links + ')' : 'the difficulty';
    if (a < 0) {
        return 'Channeling minus ' + what + ': ' + a + ' to ' + b + '.';
    }
    return 'Channeling is then ' + span1(a, b) + ' above ' + what + '.';
}

var veinNames = { 1: 'Surface rock/tunneling', 2: 'Cave rock/zinc', 3: 'Iron', 10: 'Tin', 20: 'Copper/slate/lead', 30: 'Rock salt', 35: 'Silver', 40: 'Gold/reinforced/marble', 45: 'Sandstone' };

var tileNames = { 0: 'Dirt', 10: 'Sand/moss', 20: 'Clay/tundra', 30: 'Marsh', 35: 'Tar', 40: 'Steppe' };
var woodNames = { 2: 'Birch/pine', 4: 'Maple', 5: 'Cedar/fir', 12: 'Chestnut/linden', 15: 'Walnut', 18: 'Willow', 20: 'Oak' };

function renderHint(hint) {
    if (!hint) {
        return null;
    }
    if (hint.qlLoss) {
        return (0, _inputs.renderLoss)(hint);
    }
    if (hint.repair) {
        return (0, _inputs.renderRepair)(hint);
    }
    if (hint.stamina) {
        return (0, _inputs.renderStamina)(hint);
    }
    if (hint.reedPen) {
        return React.createElement('div', null, renderHintBox(hint), React.createElement('p', { id: 'second' },
            'The results above are for the main roll. Each reed pen also gives a second Carving knife roll: skillgain approx. ' +
            Math.round(hint.second) + '%. Alcohol and knife QL do not change it.'));
    }
    return renderHintBox(hint);
}

function renderHintBox(hint) {
    if (hint.ok) {
        return React.createElement('div', { className: 'alert alert-success', id: 'hint' }, 'Skillgain is optimal.');
    }
    if (hint.filet || hint.mining || hint.digging || hint.chopping || hint.kindling || hint.reedPen) {
        var line = function line(l, name, verbUp, verbDown) {
            return l ? React.createElement('li', { key: name }, (l.up ? verbUp : verbDown) + ' ' + name + ' to ' + span1(l.from, l.to) + ' \u2192 skillgain approx. ' + Math.round(l.gain) + '%') : null;
        };
        return React.createElement(
            'div',
            { className: 'alert alert-warning', id: 'hint' },
            React.createElement('strong', null, 'Skillgain could be higher (one change is enough):'),
            React.createElement('ul', { style: { margin: '5px 0 0', paddingLeft: 20 } },
                line(hint.knife, 'knife QL', 'increase', 'decrease'),
                line(hint.damage, 'meat damage', 'increase', 'decrease'),
                line(hint.pick, 'pickaxe QL', 'increase', 'decrease'),
                hint.veins ? React.createElement('li', { key: 'veins' }, 'with this pickaxe choose vein: ' + hint.veins.list.map(function (d) {
                    return veinNames[d] + ' (' + d + ')';
                }).join(' or ') + ' \u2192 skillgain approx. ' + Math.round(hint.veins.gain) + '%') : null,
                line(hint.shovel, 'shovel QL', 'increase', 'decrease'),
                line(hint.slope, 'slope', 'increase', 'decrease'),
                hint.tiles ? React.createElement('li', { key: 'tiles' }, 'with this shovel choose: ' + hint.tiles.list.map(function (d) {
                    return d === 'flat' ? 'Flattening/leveling' : tileNames[d] + ' (' + d + ')';
                }).join(' or ') + ' \u2192 skillgain approx. ' + Math.round(hint.tiles.gain) + '%') : null,
                line(hint.alcohol, 'alcohol level', 'increase', 'decrease'),
                line(hint.tool, hint.kindling ? 'tool QL' : { saw: 'saw QL', hatchet: 'hatchet QL' }[hint.which] || 'hatchet / saw QL', 'increase', 'decrease'),
                hint.woods ? React.createElement('li', { key: 'woods' }, 'with this tool choose wood: ' + hint.woods.list.map(function (d) {
                    return woodNames[d] + ' (' + d + ')';
                }).join(' or ') + ' \u2192 skillgain approx. ' + span1(Math.round(hint.woods.from), Math.round(hint.woods.to)) + '%') : null)
        );
    }
    var d = hint.difficulty, w = hint.wound;
    return React.createElement(
        'div',
        { className: 'alert alert-warning', id: 'hint' },
        React.createElement('strong', null, 'Skillgain could be higher:'),
        React.createElement(
            'ul',
            { style: { margin: '5px 0 0', paddingLeft: 20 } },
            React.createElement('li', null, (d.changeTo > 0 ? 'increase' : 'decrease') + ' spell difficulty by ' + span1(d.changeFrom, d.changeTo) + ' (to ' + span1(d.spellFrom, d.spellTo) + ') \u2192 skillgain approx. ' + span1(Math.round(d.gainFrom), Math.round(d.gainTo)) + '%. ' + aheadText(d)),
            w ? React.createElement('li', null, 'or ' + (w.change > 0 ? 'increase' : 'decrease') + ' the wound by ' + num1(w.change) + ' (to ' + num1(w.total) + '%) \u2192 skillgain approx. ' + Math.round(w.gain) + '%') : null
        )
    );
}

// Tool that can hold a "skill checks" rune; modes without an entry have no such field.
var runeTools = { mining: 'pickaxe', mining_ql: 'pickaxe', farming: 'rake', digging: 'shovel', creation: 'tool', chopping: 'hatchet / saw', kindling: 'tool', reed_pen: 'knife', woodcutting_ql: 'hatchet / saw', imping: 'tool', smithing_ql: 'hammer', fileting: 'knife', forestry: 'sickle', shearing: 'scissors' };

var RuneInput = React.createClass({
    displayName: 'RuneInput',

    mixins: [_reflux2.default.connect(_stores.paramsStore, 'params')],
    render: function render() {
        var tool = runeTools[this.props.kind];
        if (!tool) {
            return null;
        }
        return React.createElement(Row, null, React.createElement(Col, { md: 5 }, React.createElement(Input, {
            type: 'select',
            label: 'Rune on the ' + tool + ': \u201cskill level on skill checks\u201d',
            value: String(this.state.params.rune_check || 0),
            onChange: function onChange(evt) {
                _actions2.default.setParam({ rune_check: parseFloat(evt.target.value) });
            }
        }, [['0', 'none / other rune'], ['5', '5%'], ['10', '10%']].map(function (o) {
            return React.createElement('option', { key: o[0], value: o[0] }, o[1]);
        }))));
    }
});

var App = React.createClass({
    displayName: 'App',

    mixins: [_reflux2.default.connect(_stores.countStore, 'count'), _reflux2.default.connect(_stores.roundingStore, 'rounding'), _reflux2.default.connect(_stores.kindStore, 'kind'), _reflux2.default.connect(_stores.progressStore, 'progress'), _reflux2.default.connect(_stores.hintStore, 'hint')],

    _changeKind: function _changeKind(evt) {
        _actions2.default.setKind(evt.target.value);
    },
    render: function render() {
        var now = Math.round(this.state.progress * 10000 / 100);
        return React.createElement(
            Grid,
            null,
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 3 },
                    React.createElement(
                        'h1',
                        null,
                        'Grinder'
                    ),
                    React.createElement('p', { className: 'text-muted' }, 'Decimals: both 1.5 and 1,5 work.')
                ),
                React.createElement(
                    Col,
                    { md: 4 },
                    React.createElement(
                        Input,
                        { type: 'select', label: 'Simulation kind', onChange: this._changeKind },
                        React.createElement(
                            'option',
                            { value: 'fixed' },
                            'Fixed bonus (channeling)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'mining' },
                            'Mining / Pickaxe (skillgain)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'mining_ql' },
                            'Mining (resulting ql)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'farming' },
                            'Farming'
                        ),
                        React.createElement(
                            'option',
                            { value: 'digging' },
                            'Digging / Shovel (skillgain)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'meditation' },
                            'Meditation'
                        ),
                        React.createElement(
                            'option',
                            { value: 'creation' },
                            'Creation'
                        ),
                        React.createElement(
                            'option',
                            { value: 'chopping' },
                            'Woodcutting (chopping up logs, skillgain)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'kindling' },
                            'Woodcutting (kindling, skillgain)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'woodcutting_ql' },
                            'Woodcutting (cutting down, resulting ql)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'reed_pen' },
                            'Carving knife (reed pen, skillgain)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'repairing' },
                            'Repairing (skillgain)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'stamina' },
                            'Body stamina (skillgain)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'repair_loss' },
                            'Repairing (QL loss)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'imping' },
                            'Imping (skillgain roll)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'smithing_ql' },
                            'Smithing (ql)'
                        ),
                        React.createElement(
                            'option',
                            { value: 'taming' },
                            'Taming'
                        ),
                        React.createElement(
                            'option',
                            { value: 'fileting' },
                            'Filleting'
                        ),
                        React.createElement(
                            'option',
                            { value: 'forestry' },
                            'Pruning'
                        ),
						React.createElement(
                            'option',
                            { value: 'shearing' },
                            'Shearing'
                        )
                    )
                ),
                React.createElement(
                    Col,
                    { md: 3 },
                    React.createElement(Input, {
                        type: 'number',
                        label: 'Iteration count for the simulation',
                        ref: 'count',
                        value: this.state.count,
                        onChange: function onChange(evt) {
                            return _actions2.default.setCount(parseFloat(evt.target.value, 10));
                        }
                    })
                ),
                React.createElement(
                    Col,
                    { md: 1 },
                    React.createElement(
                        Input,
                        {
                            type: 'select',
                            label: 'Rounding',
                            ref: 'rounding',
                            value: this.state.rounding,
                            onChange: function onChange(evt) {
                                return _actions2.default.setRounding(evt.target.value);
                            }
                        },
                        React.createElement(
                            'option',
                            { value: 'nearest' },
                            'Nearest'
                        ),
                        React.createElement(
                            'option',
                            { value: 'down' },
                            'Down'
                        )
                    )
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 12 },
                    React.createElement(RuneInput, { kind: this.state.kind }),
                    React.createElement(_inputs2.default, { kind: this.state.kind })
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 4 },
                    now > 0 && now < 100 ? React.createElement(
                        'span',
                        null,
                        'Simulating... ',
                        now,
                        '%'
                    ) : null,
                    React.createElement(_stats2.default, null)
                ),
                React.createElement(
                    Col,
                    { md: 6 },
                    renderHint(this.state.hint)
                )
            ),
            React.createElement(
                Row,
                null,
                React.createElement(
                    Col,
                    { md: 12 },
                    React.createElement(_graph2.default, null)
                )
            )
        );
    }
});

window.addEventListener('DOMContentLoaded', function (evt) {

    ReactDOM.render(React.createElement(App, null), document.getElementById('main'));
});

},{"./actions":22,"./graph":23,"./inputWidgets":24,"./inputs":25,"./stats":27,"./stores":28,"react-addons-pure-render-mixin":2,"reflux":19}],27:[function(require,module,exports){
'use strict';

Object.defineProperty(exports, "__esModule", {
    value: true
});

var _reactAddonsPureRenderMixin = require('react-addons-pure-render-mixin');

var _reactAddonsPureRenderMixin2 = _interopRequireDefault(_reactAddonsPureRenderMixin);

var _reflux = require('reflux');

var _reflux2 = _interopRequireDefault(_reflux);

var _stores = require('./stores');

var _actions = require('./actions');

var _actions2 = _interopRequireDefault(_actions);

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }

var React = window.React;


function formatFreqCount(_ref) {
    var freq = _ref.freq,
        count = _ref.count;

    return React.createElement(
        'dd',
        null,
        Math.round(10000 * freq) / 100,
        '% (',
        count,
        ')'
    );
}

var Stats = React.createClass({
    displayName: 'Stats',

    mixins: [_reflux2.default.connect(_stores.statsStore, 'stats'), _reflux2.default.connect(_actions2.default.setBrush, 'brush'), _reactAddonsPureRenderMixin2.default],

    render: function render() {
        return React.createElement(
            'div',
            { className: 'well' },
            React.createElement(
                'dl',
                { className: 'dl-horizontal' },
                this.state.stats && (this.state.stats.loss || this.state.stats.max && this.state.stats.min) ? React.createElement(
                    'div',
                    null,
                    React.createElement(
                        'dt',
                        null,
                        this.state.stats.loss ? 'QL lost' : 'Range'
                    ),
                    React.createElement(
                        'dd',
                        null,
                        this.state.stats.min,
                        ' - ',
                        this.state.stats.max
                    )
                ) : null,
                this.state.stats && this.state.stats.skillgain && !this.state.stats.loss ? React.createElement(
                    'div',
                    null,
                    React.createElement(
                        'dt',
                        null,
                        this.state.stats.skillgain.label
                    ),
                    formatFreqCount(this.state.stats.skillgain)
                ) : null,
                this.state.stats && this.state.stats.success && !this.state.stats.loss ? React.createElement(
                    'div',
                    null,
                    React.createElement(
                        'dt',
                        null,
                        '0+'
                    ),
                    formatFreqCount(this.state.stats.success)
                ) : null,
                this.state.stats && this.state.stats.top && !this.state.stats.loss ? React.createElement(
                    'div',
                    null,
                    React.createElement(
                        'dt',
                        null,
                        '90+'
                    ),
                    formatFreqCount(this.state.stats.top)
                ) : null,
                this.state.stats && this.state.stats.mean ? React.createElement(
                    'div',
                    null,
                    React.createElement(
                        'dt',
                        null,
                        'Mean'
                    ),
                    React.createElement(
                        'dd',
                        null,
                        this.state.stats.loss ? +this.state.stats.mean.toPrecision(3) : Math.round(100 * this.state.stats.mean) / 100
                    )
                ) : null,
                this.state.brush ? React.createElement(
                    'div',
                    null,
                    React.createElement(
                        'dt',
                        null,
                        'Selected ',
                        this.state.stats.loss ? +this.state.brush[0].toPrecision(3) : Math.round(this.state.brush[0]),
                        ' - ',
                        this.state.stats.loss ? +this.state.brush[1].toPrecision(3) : Math.round(this.state.brush[1])
                    ),
                    formatFreqCount(this.state.stats.selected)
                ) : null,
                this.state.brush && this.state.stats.meanSelected ? React.createElement(
                    'div',
                    null,
                    React.createElement(
                        'dt',
                        null,
                        'Mean of selected'
                    ),
                    React.createElement(
                        'dd',
                        null,
                        this.state.stats.loss ? +Number(this.state.stats.meanSelected).toPrecision(3) : Math.round(100 * this.state.stats.meanSelected) / 100
                    )
                ) : null
            )
        );
    }
});

exports.default = Stats;

},{"./actions":22,"./stores":28,"react-addons-pure-render-mixin":2,"reflux":19}],28:[function(require,module,exports){
'use strict';

Object.defineProperty(exports, "__esModule", {
    value: true
});
exports.statsStore = exports.graphDataStore = exports.roundingStore = exports.countStore = exports.paramsStore = exports.kindStore = exports.progressStore = undefined;

var _slicedToArray = function () { function sliceIterator(arr, i) { var _arr = []; var _n = true; var _d = false; var _e = undefined; try { for (var _i = arr[Symbol.iterator](), _s; !(_n = (_s = _i.next()).done); _n = true) { _arr.push(_s.value); if (i && _arr.length === i) break; } } catch (err) { _d = true; _e = err; } finally { try { if (!_n && _i["return"]) _i["return"](); } finally { if (_d) throw _e; } } return _arr; } return function (arr, i) { if (Array.isArray(arr)) { return arr; } else if (Symbol.iterator in Object(arr)) { return sliceIterator(arr, i); } else { throw new TypeError("Invalid attempt to destructure non-iterable instance"); } }; }();

var _extends = Object.assign || function (target) { for (var i = 1; i < arguments.length; i++) { var source = arguments[i]; for (var key in source) { if (Object.prototype.hasOwnProperty.call(source, key)) { target[key] = source[key]; } } } return target; };

var _reflux = require('reflux');

var _reflux2 = _interopRequireDefault(_reflux);

var _actions = require('./actions');

var _actions2 = _interopRequireDefault(_actions);

function _interopRequireDefault(obj) { return obj && obj.__esModule ? obj : { default: obj }; }

var worker = new Worker('worker.v60g.js?v=22');

worker.addEventListener('message', function (evt) {
    if (evt.data.message === 'data') {
        _actions2.default.gotData(evt.data.data);
    } else if (evt.data.message === 'hint') {
        _actions2.default.gotHint(evt.data.hint);
    } else if (evt.data.message === 'progress') {
        _actions2.default.setProgress(evt.data.progress);
    }
});

var hintStore = exports.hintStore = _reflux2.default.createStore({
    init: function init() {
        this.listenTo(_actions2.default.gotHint, this.onGotHint);
        // A hint from another mode makes no sense after switching.
        this.listenTo(_actions2.default.setKind, function () {
            this.trigger(null);
        }.bind(this));
    },
    onGotHint: function onGotHint(hint) {
        this.trigger(hint);
    },
    getInitialState: function getInitialState() {
        return null;
    }
});

var progressStore = exports.progressStore = _reflux2.default.createStore({
    init: function init() {
        this.listenTo(_actions2.default.setProgress, this.onSetProgress);
    },
    onSetProgress: function onSetProgress(kind) {
        this.trigger(kind);
    },
    getInitialState: function getInitialState() {
        return 0;
    }
});

var kindStore = exports.kindStore = _reflux2.default.createStore({
    init: function init() {
        this.listenTo(_actions2.default.setKind, this.onSetKind);
    },
    onSetKind: function onSetKind(kind) {
        this.trigger(kind);
    },
    getInitialState: function getInitialState() {
        return 'fixed';
    }
});

var paramsStore = exports.paramsStore = _reflux2.default.createStore({
    init: function init() {
        var _this = this;

        this.params = {
            fixed: {
                skill: 90,
                bonus: 70,
                difficulty: 60,
                ql: 0,
                benediction: false,
                manual: false,
                target: 'item',
                alignment: 100,
                armour: 0.3,
                deed: 0,
                faith: 80,
                domain: 'own',
                altar_ql: 50,
                altar_dist: 0,
                other_level: false,
                rune: 0,
                religion: 0,
                links: 0,
                wounds: 0
            },
            mining: {
                rune_check: 0,
                which: 'mining',
                level_mining: 90,
                skill: 90,
                difficulty: 40,
                pick_skill: 90,
                pick_ql: 90
            },
            mining_ql: {
                rune_check: 0,
                skill: 95,
                difficulty: 3,
                pick_skill: 95,
                pick_rarity: 2,
                pick_ql: 95,
                vein_ql: 79,
                imbue: 100,
                rune: 0
            },
            farming: {
                rune_check: 0,
                skill: 90,
                nature_skill: 60,
                difficulty: 70,
                rake_ql: 90,
                rake_skill: 90
            },
            digging: {
                rune_check: 0,
                which: 'digging',
                skill: 90,
                shovel_ql: 90,
                digging_slope: 0,
                difficulty: '0'
            },
            meditation: {
                skill: 90,
                rug_ql: 5,
                nature_skill: 70,
                medi_cooldown: false,
                medi_tile: false,
                path_level: 11
            },
            creation: {
                rune_check: 0,
                skill: 90,
                tool_ql: 90,
                tool_skill: 0,
                difficulty: 60,
                material_ql: 99,
                imbue: 0,
                tool_rarity: 0,
                parent_skill: 0
            },
            chopping: {
                rune_check: 0,
                which: 'wood',
                axes: 0,
                skill: 50,
                tool_ql: 50,
                difficulty: 2
            },
            kindling: {
                rune_check: 0,
                skill: 50,
                alcohol: 0,
                tool: 'axe',
                tool_ql: 1,
                tool_skill: 50
            },
            stamina: {
                skill: 30,
                activity: 'mine3',
                digging_slope: 0,
                digging: 50,
                milling: 50,
                alcohol: 0
            },
            repair_loss: {
                skill: 50,
                item: '20',
                difficulty: 20,
                damage: 10,
                item_ql: 70,
                metal: 1,
                rarity: 0,
                rune_repair: 0
            },
            repairing: {
                skill: 50,
                item: '45',
                difficulty: 45,
                damage: 10,
                item_ql: 50,
                metal: 1
            },
            reed_pen: {
                rune_check: 0,
                skill: 50,
                alcohol: 0,
                tool_ql: 1
            },
            woodcutting_ql: {
                rune_check: 0,
                skill: 90,
                hatchet_ql: 90,
                hatchet_skill: 80,
                difficulty: 15,
                imbue: 0
            },
            imping: {
                rune_check: 0,
                skill: 90,
                target_ql: 90,
                tool_ql: 90,
                tool_skill: 80,
                parent_skill: 80
            },
            smithing_ql: {
                rune_check: 0,
                skill: 95,
                start_ql: 70,
                target_ql: 90,
                target_rarity: 0,
                pelt_ql: 95,
                pelt_imbue: 0,
                whetstone_ql: 95,
                whetstone_imbue: 0,
                hammer_ql: 95,
                hammer_skill: 90,
                hammer_imbue: 0,
                lump_ql: 90,
                lump_imbue: 0,
                parent_skill: 85,
                is_double: false,
                use_title: false
            },
            taming: {
                skill: 60,
                soul: 40,
                target: 'Pig',
                modifier: 1,
                age: 1.4,
                is_fo: false,
                is_hots: false,
                is_tamed: false
            },
            fileting: {
                rune_check: 0,
                difficulty: 0,
                skill: 60,
                knife_ql: 1,
                knives_skill: 50,
                knife_skill: 60,
                cooking_skill: 30
            },
            forestry: {
                rune_check: 0,
                skill: 65,
                sickle_skill: 70,
                sickle_ql: 55
            },
			shearing: {
				rune_check: 0,
				skill: 60,
				scissor_ql: 90,
				sheepAge: 42
			}
        };

        this.kind = 'fixed';

        this.listenTo(_actions2.default.setParam, function (newParams) {
            _this.current = _extends({}, _this.current, newParams);
            _this.trigger(_this.current);
        });

        var setKind = function setKind(kind) {
            _this.kind = kind;
            _this.trigger(_this.current);
        };

        this.listenTo(kindStore, setKind, setKind);
    },


    get current() {
        return this.params[this.kind];
    },

    set current(val) {
        this.params[this.kind] = val;
    },

    getInitialState: function getInitialState() {
        return this.current;
    }
});

var countStore = exports.countStore = _reflux2.default.createStore({
    init: function init() {
        this.listenTo(_actions2.default.setCount, this.onSetCount.bind(this));
    },
    onSetCount: function onSetCount(count) {
        this.trigger(count);
    },
    getInitialState: function getInitialState() {
        return 100000;
    }
});

var roundingStore = exports.roundingStore = _reflux2.default.createStore({
    init: function init() {
        this.listenTo(_actions2.default.setRounding, this.onSetRounding.bind(this));
    },
    onSetRounding: function onSetRounding(rounding) {
        this.trigger(rounding);
    },
    getInitialState: function getInitialState() {
        return "down";
    }
});

function computeMean(data, clamp) {
    var xFrom, xTo;
    if (clamp) {
        var _clamp = _slicedToArray(clamp, 2);

        xFrom = _clamp[0];
        xTo = _clamp[1];
    }
    var sumPower = 0;
    var sumCount = 0;
    data.forEach(function (_ref) {
        var power = _ref.power,
            frequency = _ref.frequency,
            count = _ref.count;

        if (!clamp || power >= xFrom && power <= xTo) {
            sumPower += power * count;
            sumCount += count;
        }
    });
    return sumPower / sumCount;
}

// Rolls that give skillgain, counted in the worker on the raw roll.
function sumGains(data) {
    var hit = 0, all = 0;
    data.forEach(function (d) {
        hit += d.gain;
        all += d.count;
    });
    return { freq: all > 0 ? hit / all : 0, count: hit, label: 'skillgain (' + (data.length && data[0].low ? data[0].shift > 0 ? '5+' : '0+' : data.length && data[0].shift > 0 ? '5-44' : '0-40') + ')' };
}

function sumValues(data, _ref2) {
    var _ref3 = _slicedToArray(_ref2, 2),
        xFrom = _ref3[0],
        xTo = _ref3[1];

    if (xTo >= 100) {
        xTo = Infinity; // Benediction can raise power up to 105
    }
    var totalFreq = 0;
    var totalCount = 0;
    data.forEach(function (_ref4) {
        var power = _ref4.power,
            frequency = _ref4.frequency,
            count = _ref4.count;

        if (power >= xFrom && power <= xTo) {
            totalFreq += frequency;
            totalCount += count;
        }
    });
    return { freq: totalFreq, count: totalCount };
}

function findMinMax(data) {
    return;
}
var graphDataStore = exports.graphDataStore = _reflux2.default.createStore({
    init: function init() {
        var _this2 = this;

        this.params = {};
        this.count = 10000;
        this.rounding = 'down';
        this.kind = 'fixed';

        var setter = function setter(key) {
            return function (value) {
                return _this2[key] = value;
            };
        };
        var setParam = function setParam(key) {
            return function (value) {
                return _this2.params[key] = value;
            };
        };
        this.listenTo(kindStore, setter('kind'), setter('kind'));
        this.listenTo(countStore, setter('count'), setter('count'));
        this.listenTo(roundingStore, setter('rounding'), setter('rounding'));

        this.listenTo(paramsStore, setter('params'), setter('params'));

        this.listenTo(_actions2.default.recalc, this.recalc);
        this.listenTo(_actions2.default.gotData, this._gotData);
    },
    recalc: function recalc() {
        var params = this.params;
        if (this.kind === 'fixed') {
            params = _extends({}, params, {
                bonus: window.castBonus(params).total,
                difficulty: params.difficulty + 3 * params.links,
                woundFactor: window.woundFactor(params.wounds),
                religion: params.manual ? 0 : params.religion
            });
        }
        worker.postMessage({ count: this.count, kind: this.kind, params: params, rounding: this.rounding });
    },
    _gotData: function _gotData(data) {
        this.trigger(data);
    }
});

var statsStore = exports.statsStore = _reflux2.default.createStore({
    init: function init() {
        this.data = [];
        this.brush = null;
        this.listenTo(graphDataStore, this._updateData);
        this.listenTo(_actions2.default.setBrush, this._updateBrush);
    },
    _updateData: function _updateData(data) {
        // A selection on the QL loss scale means nothing on the roll scale, and the other way round.
        if (this.data.length && data.length && !!this.data[0].loss !== !!data[0].loss && this.brush) {
            _actions2.default.setBrush(null);
        }
        this.data = data;
        this._update();
    },
    _updateBrush: function _updateBrush(extent) {
        this.brush = extent;
        this._update();
    },
    _update: function _update() {
        var loss = this.data.length > 0 && !!this.data[0].loss;
        var round = loss ? function (x) { return x; } : Math.round;
        this.trigger({
            skillgain: sumGains(this.data),
            success: sumValues(this.data, [0, 101]),
            loss: loss,
            selected: this.brush ? sumValues(this.data, [round(this.brush[0]), round(this.brush[1])]) : [],
            meanSelected: this.brush ? computeMean(this.data, [round(this.brush[0]), round(this.brush[1])]) : [],
            top: sumValues(this.data, [90, 101]),
            mean: computeMean(this.data),
            min: Math.min.apply(null, this.data.map(function (obj) {
                return obj.power;
            })),
            max: Math.max.apply(null, this.data.map(function (obj) {
                return obj.power;
            }))
        });
    }
});

},{"./actions":22,"reflux":19}]},{},[26]);
