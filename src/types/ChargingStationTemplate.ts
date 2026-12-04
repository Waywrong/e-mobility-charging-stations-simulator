import type { ClientRequestArgs } from 'node:http'
import type { ClientOptions } from 'ws'

import type { AutomaticTransactionGeneratorConfiguration } from './AutomaticTransactionGenerator.js'
import type { ChargingStationOcppConfiguration } from './ChargingStationOcppConfiguration.js'
import type { ConnectorStatus } from './ConnectorStatus.js'
import type { EvseTemplate } from './Evse.js'
import type { JsonObject } from './JsonType.js'
import type { OCPPProtocol } from './ocpp/OCPPProtocol.js'
import type { OCPPVersion } from './ocpp/OCPPVersion.js'
import type {
  FirmwareStatus,
  IncomingRequestCommand,
  MessageTrigger,
  RequestCommand,
} from './ocpp/Requests.js'

export enum AmpereUnits {
  AMPERE = 'A',
  CENTI_AMPERE = 'cA',
  DECI_AMPERE = 'dA',
  MILLI_AMPERE = 'mA',
}

export enum CurrentType {
  AC = 'AC',
  DC = 'DC',
}

export enum PowerUnits {
  KILO_WATT = 'kW',
  WATT = 'W',
}

export enum Voltage {
  VOLTAGE_110 = 110,
  VOLTAGE_230 = 230,
  VOLTAGE_400 = 400,
  VOLTAGE_800 = 800,
}

enum x509CertificateType {
  ChargingStationCertificate = 'ChargingStationCertificate',
  CSMSRootCertificate = 'CSMSRootCertificate',
  ManufacturerRootCertificate = 'ManufacturerRootCertificate',
  MORootCertificate = 'MORootCertificate',
  V2GCertificate = 'V2GCertificate',
  V2GRootCertificate = 'V2GRootCertificate',
}

export interface ChargingStationTemplate {
  amperageLimitationOcppKey?: string
  amperageLimitationUnit?: AmpereUnits
  AutomaticTransactionGenerator?: AutomaticTransactionGeneratorConfiguration
  automaticTransactionGeneratorPersistentConfiguration?: boolean
  autoReconnectMaxRetries?: number
  autoRegister?: boolean
  autoStart?: boolean
  baseName: string
  beginEndMeterValues?: boolean
  chargeBoxSerialNumberPrefix?: string
  chargePointModel: string
  chargePointSerialNumberPrefix?: string
  chargePointVendor: string
  /**
   * Enable physics-based coherent MeterValues generation (opt-in, default `false`).
   * When `true`, MeterValues are derived from a single physics chain
   * (V → P → I → ΔE → SoC) using a deterministic seeded PRNG and an
   * optional {@link evProfilesFile}. When `false` or absent, the random/fixed
   * per-measurand generation is used and behavior is unchanged.
   */
  /**
   * Coherent MeterValues only: the EV ends the session by itself once the
   * reported SoC reaches this percentage and {@link coherentEvStopDwellMs}
   * has elapsed. The station then sends StopTransaction with
   * {@link coherentEvStopReason}. Absent ⇒ the EV never ends the session
   * (the CSMS or the user has to stop it). STO fleet 2026-11-24..12-03:
   * most DC sessions that reach the top are ended by the car at 99 %.
   */
  coherentEvStopAtSocPercent?: number
  /**
   * Time the EV keeps charging after the reported SoC first reaches
   * {@link coherentEvStopAtSocPercent}, in milliseconds. Absent ⇒ 0.
   */
  coherentEvStopDwellMs?: number
  /**
   * StopTransaction reason sent when the EV ends the session
   * (OCPP 1.6 `Reason`, e.g. `EVDisconnected` (Phihong) or `Local` (Winline)).
   * Absent ⇒ `EVDisconnected`.
   */
  coherentEvStopReason?: string
  coherentMeterValues?: boolean
  /**
   * Ramp-up duration in milliseconds for coherent MeterValues sessions
   * (time from StartTransaction to full-power acceptance). Consumed only
   * when `coherentMeterValues` is `true`. Absent ⇒
   * `Constants.DEFAULT_COHERENT_RAMP_UP_DURATION_MS`. Real DC sessions take
   * minutes, not seconds (STO fleet 2026-11-20: 88–305 s to reach 100 kW).
   */
  coherentRampUpDurationMs?: number
  /**
   * Coherent MeterValues only: report SoC as a whole percentage (floored),
   * as real chargers do. The session keeps the fractional SoC internally.
   */
  coherentSocInteger?: boolean
  commandsSupport?: CommandsSupport
  Configuration?: ChargingStationOcppConfiguration
  Connectors?: Record<string, ConnectorStatus>
  currentOutType?: CurrentType
  customValueLimitationMeterValues?: boolean
  enableStatistics?: boolean
  /**
   * Optional EV profile file (same asset pattern as {@link idTagsFile}).
   * Consumed only when `coherentMeterValues` is `true`. Malformed or
   * missing files disable coherent generation for the station and log
   * a warning; the station still starts.
   */
  evProfilesFile?: string
  Evses?: Record<string, EvseTemplate>
  firmwareUpgrade?: FirmwareUpgrade
  firmwareVersion?: string
  firmwareVersionPattern?: string
  fixedName?: boolean
  /**
   * Continue station-initiated transactions when CSMS rejects the IdToken
   * (`idTagInfo.status` != Accepted in 1.6; `idTokenInfo.status` != Accepted
   * on `eventType=Started` in 2.0.1; mid-tx revocation on `Updated`/`Ended`
   * still tears down). Default `false`; when `true`, violates OCPP 2.0.1
   * E05.FR.09 / E05.FR.10 / E06.FR.04. Independent of `ocppStrictCompliance`
   * (operates on response handling, not schema validation). Distinct from
   * OCPP variables `StopTransactionOnInvalidId` / `StopTxOnInvalidId`
   * (mid-tx stop control); this flag overrides the start-time gate only.
   */
  forceTransactionOnInvalidIdToken?: boolean
  iccid?: string
  idTagsFile?: string
  imsi?: string
  mainVoltageMeterValues?: boolean
  /**
   * Hold the connector in its post-transaction state instead of releasing it to
   * Available when a transaction stops. In OCPP 1.6 the connector stays in
   * Finishing, in OCPP 2.0.x in Occupied, until the status is set manually
   * (simulates the cable staying plugged in until the driver unplugs it).
   * A pending Inoperative availability change is still applied. Ignored when
   * `false` (default behavior).
   */
  manualPostTransactionStatus?: boolean
  messageTriggerSupport?: Record<MessageTrigger, boolean>
  meteringPerTransaction?: boolean
  meterSerialNumberPrefix?: string
  meterType?: string
  /** @deprecated Replaced by remoteAuthorization. */
  mustAuthorizeAtRemoteStart?: boolean
  nameSuffix?: string
  numberOfConnectors?: number | number[]
  numberOfPhases?: number
  ocppPersistentConfiguration?: boolean
  ocppProtocol?: OCPPProtocol
  ocppStrictCompliance?: boolean
  ocppVersion?: OCPPVersion
  outOfOrderEndMeterValues?: boolean
  /** @deprecated Replaced by ocppStrictCompliance. */
  payloadSchemaValidation?: boolean
  phaseLineToLineVoltageMeterValues?: boolean
  /** Seconds to wait after transaction stop before transitioning connector to Available. Simulates cable-unplug delay. In OCPP 1.6 the connector stays in Finishing state; in OCPP 2.0.x it stays Occupied. 0 = immediate Available (default behavior). */
  postTransactionDelay?: number
  power?: number | number[]
  powerSharedByConnectors?: boolean
  powerUnit?: PowerUnits
  randomConnectors?: boolean
  /**
   * Optional deterministic seed for coherent MeterValues generation.
   * When set together with `coherentMeterValues=true`, the physics-based
   * generator produces reproducible MeterValues sequences for identical
   * inputs (same seed + same transactionId + same interval). Ignored when
   * `coherentMeterValues` is `false` or absent.
   */
  randomSeed?: number
  /**
   * The charge point's rated power in W. When set, a SetChargingProfile whose
   * schedule asks for more than this is answered `Rejected`, as real hardware
   * does — a charger accepts a profile only if its limit is within what the
   * unit can deliver. Leave unset (default) to accept every profile, which is
   * the upstream behavior.
   *
   * Only schedules in `W` are checked: converting `A` to W needs the voltage
   * and phase count the vehicle actually negotiated, which the simulator does
   * not model, so an `A` schedule is accepted and a warning is logged.
   */
  ratedPowerW?: number
  reconnectExponentialDelay?: boolean
  registrationMaxRetries?: number
  remoteAuthorization?: boolean
  resetTime?: number
  stationInfoPersistentConfiguration?: boolean
  /**
   * Value sent in the `info` field of StatusNotification when
   * `statusNotificationVendorFields` is enabled. Real chargers differ here:
   * Phihong sends an empty string, Winline/Dover sends `No error to report`.
   * Defaults to an empty string. Ignored when the flag is off.
   */
  statusNotificationInfo?: string
  /**
   * Send the optional `info`, `timestamp`, `vendorErrorCode` and `vendorId`
   * fields on StatusNotification, as real chargers do. `vendorId` carries
   * `chargePointVendor`, so a single template value stays consistent with what
   * BootNotification reports. Off by default, which keeps the minimal
   * `connectorId`/`errorCode`/`status` payload.
   */
  statusNotificationVendorFields?: boolean
  stopTransactionsOnStopped?: boolean
  supervisionPassword?: string
  supervisionUrlOcppConfiguration?: boolean
  supervisionUrlOcppKey?: string
  supervisionUrls?: string | string[]
  supervisionUser?: string
  templateHash?: string
  transactionDataMeterValues?: boolean
  useConnectorId0?: boolean
  voltageOut?: Voltage
  wsOptions?: WsOptions
  x509Certificates?: Record<x509CertificateType, string>
}

export interface FirmwareUpgrade extends JsonObject {
  failureStatus?: FirmwareStatus
  reset?: boolean
  versionUpgrade?: {
    patternGroup?: number
    step?: number
  }
}

export type WsOptions = ClientOptions & ClientRequestArgs

interface CommandsSupport extends JsonObject {
  incomingCommands: Record<IncomingRequestCommand, boolean>
  outgoingCommands?: Record<RequestCommand, boolean>
}
