
import { SubnetResult, SubnetBlock } from "../types";

export const ipToLong = (ip: string): number => {
  const parts = ip.split('.').map(Number);
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
};

export const longToIp = (long: number): string => {
  return [
    (long >>> 24) & 0xff,
    (long >>> 16) & 0xff,
    (long >>> 8) & 0xff,
    long & 0xff
  ].join('.');
};

export const getMaskFromPrefix = (prefix: number): number => {
  return prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
};

export const getBinaryString = (long: number): string => {
  const str = (long >>> 0).toString(2).padStart(32, '0');
  return str.match(/.{8}/g)?.join('.') || str;
};

export const isValidIp = (ip: string): boolean => {
  const regex = /^(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.(25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
  return regex.test(ip);
};

export const calculateSubnet = (ip: string, prefix: number): SubnetResult => {
  const ipLong = ipToLong(ip);
  const maskLong = getMaskFromPrefix(prefix);
  const networkLong = (ipLong & maskLong) >>> 0;
  const wildcardLong = (~maskLong) >>> 0;
  const broadcastLong = (networkLong | wildcardLong) >>> 0;

  const totalHosts = Math.pow(2, 32 - prefix);
  const usableHosts = prefix >= 31 ? 0 : totalHosts - 2;

  return {
    ipAddress: ip,
    prefix: prefix,
    networkId: longToIp(networkLong),
    broadcast: longToIp(broadcastLong),
    firstHost: prefix >= 31 ? 'N/A' : longToIp(networkLong + 1),
    lastHost: prefix >= 31 ? 'N/A' : longToIp(broadcastLong - 1),
    subnetMask: longToIp(maskLong),
    wildcardMask: longToIp(wildcardLong),
    totalHosts: totalHosts,
    usableHosts: usableHosts > 0 ? usableHosts : 0,
    binaryMask: getBinaryString(maskLong),
    binaryWildcard: getBinaryString(wildcardLong)
  };
};

export const getSubnetBlocks = (ip: string, prefix: number, parentPrefix: number): SubnetBlock[] => {
  const ipLong = ipToLong(ip);
  
  // Use the provided parentPrefix to define the boundary
  const actualParentPrefix = Math.min(prefix, parentPrefix);
  const parentMask = getMaskFromPrefix(actualParentPrefix);
  const startIpLong = (ipLong & parentMask) >>> 0;
  
  const blockSize = Math.pow(2, 32 - prefix);
  const numBlocks = Math.pow(2, prefix - actualParentPrefix);
  
  // Limit to 512 blocks for performance
  const displayLimit = Math.min(numBlocks, 512);
  const blocks: SubnetBlock[] = [];

  for (let i = 0; i < displayLimit; i++) {
    const netIdLong = (startIpLong + (i * blockSize)) >>> 0;
    const broadcastLong = (netIdLong + blockSize - 1) >>> 0;
    
    blocks.push({
      index: i + 1,
      networkId: longToIp(netIdLong),
      broadcast: longToIp(broadcastLong),
      range: prefix >= 31 ? 'N/A' : `${longToIp(netIdLong + 1)} - ${longToIp(broadcastLong - 1)}`,
      isCurrent: (ipLong >= netIdLong && ipLong <= broadcastLong)
    });
  }

  return blocks;
};
