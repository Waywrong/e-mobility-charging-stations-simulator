/**
 * @file Tests for OCPP16ServiceUtils.maybeEndSessionByEv
 * @module OCPP 1.6 — §6.12 StopTransaction (EV-initiated end of charge, coherent MeterValues)
 * @description The simulated EV ends the transaction itself once the reported SoC reaches
 * `coherentEvStopAtSocPercent` and `coherentEvStopDwellMs` has elapsed.
 */

import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'

import type { ChargingStation } from '../../../../src/charging-station/index.js'
import type { CoherentSession } from '../../../../src/charging-station/meter-values/types.js'

import { OCPP16ServiceUtils } from '../../../../src/charging-station/ocpp/1.6/OCPP16ServiceUtils.js'
import {
  type ChargingStationInfo,
  OCPP16StopTransactionReason,
  type StopTransactionResponse,
} from '../../../../src/types/index.js'
import { standardCleanup } from '../../../helpers/TestLifecycleHelpers.js'

const buildStation = (
  stationInfo: Partial<ChargingStationInfo>,
  socPercent: number
): { session: CoherentSession; station: ChargingStation } => {
  const session = { socPercent, transactionId: 7 } as unknown as CoherentSession
  const station = {
    getCoherentSession: (transactionId: number | string) =>
      transactionId === 7 ? session : undefined,
    logPrefix: () => 'test |',
    stationInfo,
  } as unknown as ChargingStation
  return { session, station }
}

await describe('OCPP16ServiceUtils.maybeEndSessionByEv', async () => {
  afterEach(() => {
    standardCleanup()
    mock.restoreAll()
  })

  const stubStop = () =>
    mock.method(OCPP16ServiceUtils, 'stopTransactionOnConnector', () =>
      Promise.resolve({} as StopTransactionResponse)
    )

  await it('should do nothing when coherentEvStopAtSocPercent is absent', () => {
    const stop = stubStop()
    const { station } = buildStation({}, 100)
    assert.strictEqual(OCPP16ServiceUtils.maybeEndSessionByEv(station, 1, 7, 0), false)
    assert.strictEqual(stop.mock.callCount(), 0)
  })

  await it('should not stop below the threshold', () => {
    const stop = stubStop()
    const { session, station } = buildStation({ coherentEvStopAtSocPercent: 99 }, 98.9)
    assert.strictEqual(OCPP16ServiceUtils.maybeEndSessionByEv(station, 1, 7, 0), false)
    assert.strictEqual(session.evStopArmedAtMs, undefined)
    assert.strictEqual(stop.mock.callCount(), 0)
  })

  await it('should compare the floored SoC when coherentSocInteger is set', () => {
    const stop = stubStop()
    const { station } = buildStation(
      { coherentEvStopAtSocPercent: 99, coherentSocInteger: true },
      98.99
    )
    assert.strictEqual(OCPP16ServiceUtils.maybeEndSessionByEv(station, 1, 7, 0), false)
    assert.strictEqual(stop.mock.callCount(), 0)
  })

  await it('should wait for the dwell time, then stop once with the configured reason', () => {
    const stop = stubStop()
    const { session, station } = buildStation(
      {
        coherentEvStopAtSocPercent: 99,
        coherentEvStopDwellMs: 300_000,
        coherentEvStopReason: OCPP16StopTransactionReason.LOCAL,
        coherentSocInteger: true,
      },
      99.2
    )
    assert.strictEqual(OCPP16ServiceUtils.maybeEndSessionByEv(station, 1, 7, 1_000), false)
    assert.strictEqual(session.evStopArmedAtMs, 1_000)
    assert.strictEqual(OCPP16ServiceUtils.maybeEndSessionByEv(station, 1, 7, 300_999), false)
    assert.strictEqual(stop.mock.callCount(), 0)
    assert.strictEqual(OCPP16ServiceUtils.maybeEndSessionByEv(station, 1, 7, 301_000), true)
    assert.strictEqual(stop.mock.callCount(), 1)
    assert.deepStrictEqual(stop.mock.calls[0].arguments.slice(1), [
      1,
      OCPP16StopTransactionReason.LOCAL,
    ])
    assert.strictEqual(OCPP16ServiceUtils.maybeEndSessionByEv(station, 1, 7, 400_000), false)
    assert.strictEqual(stop.mock.callCount(), 1)
  })

  await it('should default the reason to EVDisconnected and the dwell to 0', () => {
    const stop = stubStop()
    const { station } = buildStation({ coherentEvStopAtSocPercent: 99 }, 99)
    assert.strictEqual(OCPP16ServiceUtils.maybeEndSessionByEv(station, 2, 7, 0), true)
    assert.deepStrictEqual(stop.mock.calls[0].arguments.slice(1), [
      2,
      OCPP16StopTransactionReason.EV_DISCONNECTED,
    ])
  })

  await it('should ignore a transaction without a coherent session', () => {
    const stop = stubStop()
    const { station } = buildStation({ coherentEvStopAtSocPercent: 99 }, 100)
    assert.strictEqual(OCPP16ServiceUtils.maybeEndSessionByEv(station, 1, 8, 0), false)
    assert.strictEqual(stop.mock.callCount(), 0)
  })
})
