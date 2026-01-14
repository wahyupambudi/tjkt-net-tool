
export interface SubnetResult {
  ipAddress: string;
  prefix: number;
  networkId: string;
  broadcast: string;
  firstHost: string;
  lastHost: string;
  subnetMask: string;
  wildcardMask: string;
  totalHosts: number;
  usableHosts: number;
  binaryMask: string;
  binaryWildcard: string;
}

export interface SubnetBlock {
  index: number;
  networkId: string;
  range: string;
  broadcast: string;
  isCurrent: boolean;
}

export interface CalculationHistory {
  id: string;
  timestamp: number;
  result: SubnetResult;
}
