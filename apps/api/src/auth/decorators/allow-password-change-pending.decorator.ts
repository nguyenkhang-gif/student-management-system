

import { Reflector } from '@nestjs/core';

export const AllowPasswordChangePending = Reflector.createDecorator<boolean>()