import { Linking } from "react-native";
import InAppBrowser from "react-native-inappbrowser-reborn";
import CONSTANTS from "../constants";

export const hasQueryParams = (url: string) => /\?.+/.test(url);

let isInAppBrowserActive = false;
export const openExternal = async (url: string) => {
  if (!url || typeof url !== "string") return;

  if (isInAppBrowserActive) {
    return;
  }

  isInAppBrowserActive = true;

  try {
    const available = await InAppBrowser.isAvailable();

    if (available) {
      const result = await InAppBrowser.open(url, {
        dismissButtonStyle: "close",
        preferredBarTintColor: "#000000",
        preferredControlTintColor: "#ffffff",
        enableUrlBarHiding: true,
        showTitle: true,
      });

      if (result.type === "dismiss") {
      }
    } else {
      await Linking.openURL(url);
    }
  } catch (error) {
    console.log("LOG_BROWSER: InAppBrowser error:", error);
  } finally {
    setTimeout(() => {
      isInAppBrowserActive = false;
    }, 300);
  }
};

export const sendataToWebView = async (webViewRef: any, message: any) => {
  if (!webViewRef.current) {
    return;
  }

  const script = `
                (function() {
                    window.postMessage(${JSON.stringify(message)}, "*");
                })();
                true;
            `;
  webViewRef.current.injectJavaScript(script);
}

export const log = async (webViewRef: any, message: any) => {
  if (!webViewRef.current) {
    return;
  }

  const logMessage = {
    id: CONSTANTS.LOG_DEBUG,
    message: message,
  };

  const script = `
                (function() {
                    window.postMessage(${JSON.stringify(logMessage)}, "*");
                })();
                true;
            `;
  webViewRef.current.injectJavaScript(script);
}

// Override window.open
export const injectedJS = `
    (function() {
    window.open = function(url, target) {
        window.ReactNativeWebView.postMessage(
        JSON.stringify({
            type: "OPEN_EXTERNAL",
            url: url,
            target: target || '_blank'
        })
        );
        return null;
    };
    })();
    true;
`;