import { Image, View } from "react-native";

const fallbackView = (
    <View style={{ height: '100%', width: '100%', justifyContent: 'center', alignItems: 'center' }}>
        <Image
            source={require('../../assets/images/app-logo.png')}
            style={{ height: 70, width: 250 }}
        />
    </View>
);

export default fallbackView;