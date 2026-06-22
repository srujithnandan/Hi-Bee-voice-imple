import { logger } from '@main/logger';
import { TTSRequest, TTSResult } from './TTSProvider';
import { ElevenLabsProvider } from './ElevenLabsProvider';
import { GoogleTTSProvider } from './GoogleTTSProvider';
import { AzureTTSProvider } from './AzureTTSProvider';
import { elevenLabsApiKey, azureSpeechKey } from '@main/env';

export class TTSFactory {
  private static azureTts = new AzureTTSProvider();
  private static elevenLabs = new ElevenLabsProvider();
  private static googleTts = new GoogleTTSProvider();

  static async synthesizeSpeech(request: TTSRequest): Promise<TTSResult> {
    try {
      // Prioritize Azure Speech TTS if configured
      if (azureSpeechKey) {
        return await this.azureTts.synthesizeSpeech(request);
      }

      // Use ElevenLabs as fallback if API key is present
      if (elevenLabsApiKey) {
        // ElevenLabs multilingual_v2 supports Hindi, Tamil, English, etc.
        // It DOES NOT support Telugu, Kannada, Malayalam, Bengali, Gujarati, Punjabi.
        const lang = request.languageCode || 'en-US';
        const unsupportedElevenLabs = ['te', 'kn', 'ml', 'bn', 'gu', 'pa'];
        const isUnsupported = unsupportedElevenLabs.some((code) =>
          lang.toLowerCase().startsWith(code),
        );

        if (isUnsupported) {
          logger.info(
            `[TTSFactory] ElevenLabs does not support ${lang}. Falling back to Google TTS.`,
          );
          return await this.googleTts.synthesizeSpeech(request);
        }

        return await this.elevenLabs.synthesizeSpeech(request);
      } else {
        logger.warn(
          '[TTSFactory] No API key (Azure or ElevenLabs) found. Falling back to Google TTS.',
        );
        return await this.googleTts.synthesizeSpeech(request);
      }
    } catch (err) {
      logger.warn(
        '[TTSFactory] Selected TTS provider failed, falling back to Google TTS...',
        err,
      );
      // Fallback
      return await this.googleTts.synthesizeSpeech(request);
    }
  }
}
