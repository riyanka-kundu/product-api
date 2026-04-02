import { Global, Module } from '@nestjs/common';

import { HelperService } from '@/modules/helper/helper.service';
import { StripeService } from '@/modules/helper/stripe.service';

@Global()
@Module({
  providers: [HelperService, StripeService],
  exports: [HelperService, StripeService],
})
export class HelperModule {}
