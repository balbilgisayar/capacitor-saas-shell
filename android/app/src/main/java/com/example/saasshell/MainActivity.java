package com.example.saasshell;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ShellNavigationPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
