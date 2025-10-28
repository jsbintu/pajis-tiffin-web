import { Injectable } from '@nestjs/common';

@Injectable()
export class PricingService {
  // Ontario only: 13% HST
  private readonly HST_ON = 0.13;

  estimate(subtotalCad: number, province: string) {
    if (province !== 'ON') {
      throw new Error('Only Ontario (ON) is supported');
    }
    const taxRate = this.HST_ON;
    const taxCad = this.round2(subtotalCad * taxRate);
    const totalCad = this.round2(subtotalCad + taxCad);
    return { province, taxRate, taxCad, totalCad };
  }

  private round2(n: number) {
    return Math.round(n * 100) / 100;
  }
}
