package br.wendel.evolution;

import android.os.Build;
import android.os.Bundle;
import android.view.ViewGroup.MarginLayoutParams;
import android.webkit.WebView;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        final WebView web = getBridge().getWebView();

        // Do Android 15 em diante o app ocupa a tela toda: desconta as barras do sistema e o teclado.
        // Nas versões anteriores o adjustResize já faz isso.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.VANILLA_ICE_CREAM) {
            ViewCompat.setOnApplyWindowInsetsListener(web, (v, janela) -> {
                Insets i = janela.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime()
                );
                MarginLayoutParams m = (MarginLayoutParams) v.getLayoutParams();
                m.setMargins(i.left, i.top, i.right, i.bottom);
                v.setLayoutParams(m);
                return WindowInsetsCompat.CONSUMED;
            });
            ViewCompat.requestApplyInsets(web);
        }

        // Voltar: primeiro o app fecha a janela ou volta de aba; se não houver nada, minimiza.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                web.evaluateJavascript("Boolean(window.aoVoltar && window.aoVoltar())", (tratado) -> {
                    if (!"true".equals(tratado)) moveTaskToBack(true);
                });
            }
        });
    }
}
