import CONSTANTS from "../constants";
import { hasQueryParams } from "../utils/helper";
import useDeviceInfo from "./useDeviceInfo";

const getNavigateURLParams = (navigateTo: string, deviceInfo: object) => {
    const queryParamsSymbol = hasQueryParams(navigateTo) ? '&' : '?';
    const nativeId = deviceInfo?.nativeId;
    const nativeVer = deviceInfo?.nativeVer;
    const locale = deviceInfo?.locales?.[0]?.languageTag;
    const language = deviceInfo?.locales?.[0]?.languageCode;
    const fcmToken = deviceInfo?.fcmToken;
    const timeStamp = Math.floor(Date.now() / 1000);

    const params = new URLSearchParams();

    const queryParams = {
        nativeId,
        nativeVer,
        locale,
        language,
        fcmToken,
        _ts: timeStamp,
    };

    Object.entries(queryParams).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
            params.append(key, String(value));
        }
    });

    return `${queryParamsSymbol}${params.toString()}`;

}

const useGetFirstLaunchURL = (deviceInfo: any) => {
    const firstLaunchURL =
        CONSTANTS?.FIRST_LAUNCH_URL +
        getNavigateURLParams(CONSTANTS?.FIRST_LAUNCH_URL, deviceInfo);
    console.log('LOG_FIRST_LAUNCH_URL', firstLaunchURL);

    return firstLaunchURL;
};

export default useGetFirstLaunchURL;