import {
    isNull,
    isUndefined,
    isNil,
    isObject,
    isNonEmptyObject,
    isString,
    isEmptyString,
    isNonEmptyString,
    isNumber,
    isEmptyArray,
    isArrayWithLessThanNValues
  } from './checks'
  
  describe('checks', () => {
    describe('isNull', () => {
      it('should return true for a null value', () => {
        expect(isNull(null)).toBe(true)
      })
  
      it('should return false for a value other than null', () => {
        expect(isNull(undefined)).toBe(false)
        expect(isNull()).toBe(false)
        expect(isNull('')).toBe(false)
        expect(isNull(0)).toBe(false)
        expect(isNull(1)).toBe(false)
        expect(isNull('null')).toBe(false)
      })
    })
  
    describe('isUndefined', () => {
      it('should return true for an undefined value', () => {
        expect(isUndefined(undefined)).toBe(true)
        expect(isUndefined()).toBe(true)
      })
      it('should return false for a value other than undefined', () => {
        expect(isUndefined(null)).toBe(false)
        expect(isUndefined('')).toBe(false)
        expect(isUndefined(0)).toBe(false)
        expect(isUndefined(1)).toBe(false)
        expect(isUndefined('undefined')).toBe(false)
      })
    })
  
    describe('isNil', () => {
      it('should return true for undefined or null values', () => {
        expect(isNil(undefined)).toBe(true)
        expect(isNil()).toBe(true)
        expect(isNil(null)).toBe(true)
      })
      it('should return false for values other than undefined and null', () => {
        expect(isNil('null')).toBe(false)
        expect(isNil('')).toBe(false)
        expect(isNil(0)).toBe(false)
        expect(isNil(1)).toBe(false)
        expect(isNil('undefined')).toBe(false)
        expect(isNil(false)).toBe(false)
      })
    })
    describe('isObject', () => {
      it('should return true for objects regardless if those are empty', () => {
        expect(isObject({})).toBe(true)
        expect(isObject({ key1: 'value1' })).toBe(true)
        expect(isObject(new Object())).toBe(true)
      })
      it('should return false for primitives and arrays', () => {
        expect(isObject()).toBe(false)
        expect(isObject([{ key1: 'value1' }])).toBe(false)
        expect(isObject([])).toBe(false)
        expect(isObject('')).toBe(false)
        expect(isObject(1)).toBe(false)
        expect(isObject(0)).toBe(false)
        expect(isObject(true)).toBe(false)
        expect(isObject(false)).toBe(false)
        expect(isObject(null)).toBe(false)
        expect(isObject(NaN)).toBe(false)
        expect(isObject('undefined')).toBe(false)
      })
    })
    describe('isNonEmptyObject', () => {
      it('should return true for non empty objects', () => {
        expect(isNonEmptyObject({ key1: 'value1' })).toBe(true)
        expect(isNonEmptyObject(new Object())).toBe(false)
      })
      it('should return false for empty objects and other types', () => {
        expect(isNonEmptyObject({})).toBe(false)
        expect(isNonEmptyObject()).toBe(false)
        expect(isNonEmptyObject([{ key1: 'value1' }])).toBe(false)
        expect(isNonEmptyObject([])).toBe(false)
        expect(isNonEmptyObject('')).toBe(false)
        expect(isNonEmptyObject(1)).toBe(false)
        expect(isNonEmptyObject(0)).toBe(false)
        expect(isNonEmptyObject(true)).toBe(false)
        expect(isNonEmptyObject(false)).toBe(false)
        expect(isNonEmptyObject(null)).toBe(false)
        expect(isNonEmptyObject(NaN)).toBe(false)
        expect(isNonEmptyObject('undefined')).toBe(false)
      })
    })
    describe('isString', () => {
      describe('given a string', () => {
        it('should return true when empty', () => {
          expect(isString('')).toBe(true)
          expect(isString(' ')).toBe(true)
          expect(isString('    ')).toBe(true)
        })
        it('should return true when non empty', () => {
          expect(isString('hello')).toBe(true)
          expect(isString(' hello')).toBe(true)
          expect(isString('hello ')).toBe(true)
          expect(isString(' hello ')).toBe(true)
        })
      })
      describe('given a non string', () => {
        it('should return false', () => {
          expect(isString()).toBe(false)
          expect(isString({})).toBe(false)
          expect(isString(1)).toBe(false)
          expect(isString(['h', 'e', 'l', 'l', 'o'])).toBe(false)
          expect(isString([])).toBe(false)
          expect(isString(false)).toBe(false)
          expect(isString(true)).toBe(false)
        })
      })
    })
    describe('isEmptyString', () => {
      describe('given an empty string', () => {
        it('should return true', () => {
          expect(isEmptyString('')).toBe(true)
          expect(isEmptyString(' ')).toBe(true)
          expect(isEmptyString('    ')).toBe(true)
          expect(isEmptyString('i')).toBe(false)
        })
      })
    })
    describe('isNonEmptyString', () => {
      describe('given a non string', () => {
        it('should return false', () => {
          expect(isNonEmptyString()).toBe(false)
          expect(isNonEmptyString({})).toBe(false)
          expect(isNonEmptyString(1)).toBe(false)
          expect(isNonEmptyString(['h', 'e', 'l', 'l', 'o'])).toBe(false)
          expect(isNonEmptyString([])).toBe(false)
          expect(isNonEmptyString(false)).toBe(false)
          expect(isNonEmptyString(true)).toBe(false)
        })
      })
      describe('given a string', () => {
        it('should return false when empty', () => {
          expect(isNonEmptyString('')).toBe(false)
          expect(isNonEmptyString(' ')).toBe(false)
          expect(isNonEmptyString('    ')).toBe(false)
        })
        it('should return true when non empty', () => {
          expect(isNonEmptyString('hello')).toBe(true)
          expect(isNonEmptyString(' hello')).toBe(true)
          expect(isNonEmptyString('hello ')).toBe(true)
          expect(isNonEmptyString(' hello ')).toBe(true)
        })
      })
      describe('isNumber', () => {
        describe('given a number', () => {
          it('should return true', () => {
            expect(isNumber(0)).toBe(true)
            expect(isNumber(1)).toBe(true)
            expect(isNumber(1.2)).toBe(true)
            expect(isNumber(-1)).toBe(true)
            expect(isNumber(-1.2)).toBe(true)
          })
        })
        describe('given a non number', () => {
          it('should return false', () => {
            expect(isNumber()).toBe(false)
            expect(isNumber({})).toBe(false)
            expect(isNumber([])).toBe(false)
            expect(isNumber('')).toBe(false)
            expect(isNumber('1')).toBe(false)
            expect(isNumber(true)).toBe(false)
            expect(isNumber(false)).toBe(false)
            expect(isNumber(null)).toBe(false)
            expect(isNumber(undefined)).toBe(false)
          })
        })
      })
    })
  
    describe('isEmptyString', () => {
      it('should return true for an empty string', () => {
        expect(isEmptyString('')).toBe(true)
      })
  
      it('should return true for a string with only spaces', () => {
        expect(isEmptyString('   ')).toBe(true)
      })
  
      it('should return false for a non-empty string', () => {
        expect(isEmptyString('hello')).toBe(false)
      })
  
      it('should return false for a string with spaces and characters', () => {
        expect(isEmptyString(' hello ')).toBe(false)
      })
  
      it('should return false for a non-string value', () => {
        expect(isEmptyString(123)).toBe(false)
        expect(isEmptyString(null)).toBe(false)
        expect(isEmptyString(undefined)).toBe(false)
        expect(isEmptyString({})).toBe(false)
        expect(isEmptyString([])).toBe(false)
      })
    })
  
    describe('isEmptyArray', () => {
      it('should return true for an empty array', () => {
        expect(isEmptyArray([])).toBe(true)
      })
  
      it('should return false for a non-empty array', () => {
        expect(isEmptyArray([1, 2, 3])).toBe(false)
      })
  
      it('should return false for a non-array value', () => {
        expect(isEmptyArray('')).toBe(false)
        expect(isEmptyArray(123)).toBe(false)
        expect(isEmptyArray(null)).toBe(false)
        expect(isEmptyArray(undefined)).toBe(false)
        expect(isEmptyArray({})).toBe(false)
      })
    })
  
    describe('isArrayWithLessThanNValues', () => {
      it('should return true for arrays with less than n values', () => {
        const n = 3
        expect(isArrayWithLessThanNValues(n)([])).toBe(true)
        expect(isArrayWithLessThanNValues(n)([1])).toBe(true)
        expect(isArrayWithLessThanNValues(n)([1, 2])).toBe(true)
      })
  
      it('should return false for arrays with n or more values', () => {
        const n = 3
        expect(isArrayWithLessThanNValues(n)([1, 2, 3])).toBe(false)
        expect(isArrayWithLessThanNValues(n)([1, 2, 3, 4])).toBe(false)
      })
  
      it('should return false for non-array values', () => {
        const n = 3
        expect(isArrayWithLessThanNValues(n)(null)).toBe(false)
        expect(isArrayWithLessThanNValues(n)(undefined)).toBe(false)
        expect(isArrayWithLessThanNValues(n)('')).toBe(false)
        expect(isArrayWithLessThanNValues(n)(1)).toBe(false)
        expect(isArrayWithLessThanNValues(n)({})).toBe(false)
      })
  
      it('should return false for non-numeric n values', () => {
        expect(isArrayWithLessThanNValues('a')([])).toBe(false)
        expect(isArrayWithLessThanNValues('a')([1])).toBe(false)
        expect(isArrayWithLessThanNValues('a')([1, 2])).toBe(false)
      })
    })
  })
  