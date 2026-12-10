import { SmartlingBaseApi, encodePathSegment } from "../base";
import { AccessTokenProvider } from "../auth/access-token-provider";
import { Logger } from "../logger";
import { SmartlingListResponse } from "../http/smartling-list-response";
import { SubscriptionDto } from "./dto/subscription-dto";
import { SubscriptionSecretDto } from "./dto/subscription-secret-dto";
import { SubscriptionStatisticsDto } from "./dto/subscription-statistics-dto";
import { WebhookEventTypeDto } from "./dto/webhook-event-type.dto";
import { CreateSubscriptionParameters } from "./params/create-subscription-parameters";
import { UpdateSubscriptionParameters } from "./params/update-subscription-parameters";
import { UpdateSubscriptionSecretParameters } from "./params/update-subscription-secret-parameters";
import { ScrollableResponse } from "./dto/scrollable-response";
import { SubscriptionAttemptedEventDto } from "./dto/subscription-attempted-event-dto";
import { SubscriptionEventDto } from "./dto/subscription-event-dto";
import { SubscriptionEventAttemptDto } from "./dto/subscription-event-attempt-dto";
import { GetSubscriptionEventsParameters } from "./params/get-subscription-events-parameters";

export class SmartlingWebhooksApi extends SmartlingBaseApi {
    constructor(smartlingApiBaseUrl: string, authApi: AccessTokenProvider, logger: Logger) {
        super(logger);
        this.authApi = authApi;
        this.entrypoint = `${smartlingApiBaseUrl}/webhooks-api/v2`;
    }

    async getSubscriptions(
        accountUid: string
    ): Promise<SmartlingListResponse<SubscriptionDto>> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions`
        );
    }

    async getSubscription(
        accountUid: string,
        subscriptionUid: string
    ): Promise<SubscriptionDto> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}`
        );
    }

    async createSubscription(
        accountUid: string,
        params: CreateSubscriptionParameters
    ): Promise<SubscriptionDto> {
        return await this.makeRequest(
            "post",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions`,
            JSON.stringify(params.export())
        );
    }

    async updateSubscription(
        accountUid: string,
        subscriptionUid: string,
        params: UpdateSubscriptionParameters
    ): Promise<SubscriptionDto> {
        return await this.makeRequest(
            "put",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}`,
            JSON.stringify(params.export())
        );
    }

    async deleteSubscription(
        accountUid: string,
        subscriptionUid: string
    ): Promise<void> {
        return await this.makeRequest(
            "delete",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}`
        );
    }

    async enableSubscription(
        accountUid: string,
        subscriptionUid: string
    ): Promise<void> {
        return await this.makeRequest(
            "post",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}/enable`
        );
    }

    async disableSubscription(
        accountUid: string,
        subscriptionUid: string
    ): Promise<void> {
        return await this.makeRequest(
            "post",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}/disable`
        );
    }

    async testSubscription(
        accountUid: string,
        subscriptionUid: string
    ): Promise<void> {
        return await this.makeRequest(
            "post",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}/test`
        );
    }

    async getSubscriptionSecret(
        accountUid: string,
        subscriptionUid: string
    ): Promise<SubscriptionSecretDto> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}/secret`
        );
    }

    async updateSubscriptionSecret(
        accountUid: string,
        subscriptionUid: string,
        params: UpdateSubscriptionSecretParameters
    ): Promise<SubscriptionSecretDto> {
        return await this.makeRequest(
            "put",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}/secret`,
            JSON.stringify(params.export())
        );
    }

    async getSubscriptionStatistics(
        accountUid: string,
        subscriptionUid: string
    ): Promise<SubscriptionStatisticsDto> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}/statistics`
        );
    }

    async getSubscriptionEvents(
        accountUid: string,
        subscriptionUid: string,
        params?: GetSubscriptionEventsParameters
    ): Promise<ScrollableResponse<SubscriptionAttemptedEventDto>> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}/events`,
            params ? params.export() : undefined
        );
    }

    async getSubscriptionEvent(
        accountUid: string,
        subscriptionUid: string,
        eventId: string
    ): Promise<SubscriptionEventDto> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}/events/${encodePathSegment(eventId)}`
        );
    }

    async getSubscriptionEventAttempts(
        accountUid: string,
        subscriptionUid: string,
        eventId: string
    ): Promise<SmartlingListResponse<SubscriptionEventAttemptDto>> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}/events/${encodePathSegment(eventId)}/attempts`
        );
    }

    async sendSubscriptionEvent(
        accountUid: string,
        subscriptionUid: string,
        eventId: string
    ): Promise<void> {
        return await this.makeRequest(
            "post",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/subscriptions/${encodePathSegment(subscriptionUid)}/events/${encodePathSegment(eventId)}/send`
        );
    }

    async getAvailableEventTypes(accountUid: string): Promise<WebhookEventTypeDto[]> {
        return await this.makeRequest(
            "get",
            `${this.entrypoint}/accounts/${encodePathSegment(accountUid)}/available-event-types`
        );
    }
}
