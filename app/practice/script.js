(function () {
  const promisePooling = function (funcs, limit) {
    let i = 0,
      activeC = 0,
      results = [];
    return new Promise((resolve) => {
      const batchPromises = () => {
        if (i >= funcs.length && activeC == 0) {
          resolve(results);
          return;
        }
        while (i < funcs.length && activeC < limit) {
          let curr = i;
          activeC++;
          i++;
          funcs[curr]()
            .then((res) => {
              results[curr] = res;
            })
            .catch((err) => {
              results[curr] = err;
            })
            .finally(() => {
              activeC--;
              batchPromises();
            });
        }
      };
      batchPromises();
    });
  };
  const throttle = (
    fn,
    delay,
    { leading, trailing } = { leading: true, trailing: true },
  ) => {
    let isThrottled = false;
    let pending = false;
    let overrideargs = null;
    let timeout;
    return function (...args) {
      overrideargs = args;
      if (isThrottled) {
        pending = true;
        return;
      }
      isThrottled = true;
      if (leading || pending) {
        pending = false;
        fn.apply(this, overrideargs);
      }
      timeout = setTimeout(() => {
        isThrottled = false;
        if (trailing || pending) {
          fn.apply(this, overrideargs);
        }
      }, delay);
    };
  };

  const debounce = (
    fn,
    delay,
    { leading, trailing } = { leading: true, trailing: true },
  ) => {
    let timeout = null;
    let already = false;
    return function (...args) {
      if (!timeout) {
        if (leading) {
          fn.apply(this, args);
          already = true;
        }
      } else {
        clearTimeout(timeout);
        already = false;
      }
      timeout = setTimeout(() => {
        timeout = null;
        if (trailing || !already) {
          fn.apply(this, args);
        }
      }, delay);
    };
  };

  const curry = function (fn) {
    let expected = fn.length;
    let actual = 0;
    let bound = fn.bind(this);
    const curriedFn = function (...args) {
      actual += arguments.length;
      if (actual >= expected) {
        const res = bound.call(this, ...args);
        return res;
      } else {
        bound = bound.bind(this, ...args);
        return curriedFn;
      }
    };
    return curriedFn;
  };
  const checkIfInstanceOf = function (obj, classFunction) {
    if (obj == null || classFunction.prototype == null) throw 'asfaf';
    let proto = Object.getPrototypeOf(obj);
    while (proto) {
      if (proto == classFunction.prototype) return true;
      proto = Object.getPrototypeOf(proto);
    }
    return false;
  };

  const createInfiniteObject = function () {
    const proxy = {
      get: function (_, prop) {
        return prop;
      },
    };

    let obj = {};
    let proxiedObj = new Proxy(obj, proxy);
    return proxiedObj;
  };

  const memoize = (fn) => {
    let map = new Map();
    let pivot = map;
    return function (...args) {
      for (const arg of args) {
        if (!pivot.has(arg)) {
          pivot.set(arg, new Map());
        }
        pivot = pivot.get(arg);
      }
      if (pivot.has('result')) {
        return pivot.get('result');
      }
      const res = fn.apply(this, args);
      pivot.set('result', res);
      return res;
    };
  };

  const sequence = function (funcs) {
    return async function (callback, data) {
      let acc = data || null;
      for (const func of funcs) {
        try {
          const promisify = () => {
            return new Promise((resolve, reject) => {
              func((err, result) => {
                if (err) {
                  reject(err);
                } else {
                  resolve(result);
                }
              }, acc);
            });
          };
          acc = await promisify();
        } catch (err) {
          callback(err, undefined);
        }
      }
      callback(undefined, acc);
    };
  };

  const parallel = function (funcs) {
    return async function (callback, data) {
      let acc = data || null;
      let results = [];
      for (let i = 0; i < funcs.length; i++) {
        if (hasError) return;
        funcs[i]((err, result) => {
          if (err) {
            hasError = true;
            callback(err, undefined);
          } else {
            results[i] = result;
            if (i == funcs.length - 1) {
              callback(undefined, results);
            }
          }
        }, acc);
      }
    };
  };

  const getFeatures = () => {
    return new Promise((resolve) => {
      setTimeout(() => SAMPLE_FEARURES, 3000);
    });
  };
  const TTL = 5 * 60 * 1000;
  let map = {
    featureFlags: null,
    expires: Date.now() + TTL,
  };
  const getFeatureFlag = (featureName, defaultValue) => {
    if (!!map.featureFlags && map.expires > Date.now()) {
      //cache hit
      if (map.featureFlags.hasOwnProperty(featureName)) {
        return map.featureFlags[featureName];
      }
      return defaultValue;
    }
    let promise;
    if (promise instanceof Promise) {
      promise.then(() => {
        if (map.featureFlags.hasOwnProperty(featureName)) {
          return map.featureFlags[featureName];
        }
        return defaultValue;
      });
    }
    promise = getFeatures()
      .then((res) => {
        map = {
          featureFlags: res,
          expires: Date.now() + TTL,
        };
        if (map.featureFlags.hasOwnProperty(featureName)) {
          return map.featureFlags[featureName];
        }
        return defaultValue;
      })
      .catch(() => {
        // do nothing
      })
      .finally(() => {
        promise = null;
      });
    return promise;
  };

  const myIterator = () => {
    let cursor = 0;
    return {
      [Symbol.asyncIterator]() {
        return {
          next: async () => {
            const res = await fetch(
              `https://dummyjson.com/products?limit=10&skip=${cursor}`,
            );
            const response = await res.json();
            cursor++;
            if (cursor === 10 || !response?.products?.length) {
              return { value: response, done: true };
            }
            return { value: response, done: false };
          },
        };
      },
    };
  };

  async function* myGenerator() {
    let cursor = 0;
    while (true) {
      const res = await fetch(
        `https://dummyjson.com/products?limit=10&skip=${cursor}`,
      );
      const response = await res.json();
      cursor++;
      if (cursor === 10 || !response?.products?.length) {
        break;
      }
      yield response;
    }
  }

  const init = async () => {
    for await (const bla of myIterator()) {
      console.log('Response from Iterator', bla);
    }
    for await (const bla of myGenerator()) {
      console.log('Response from generator', bla);
    }
  };
  init();
})();
