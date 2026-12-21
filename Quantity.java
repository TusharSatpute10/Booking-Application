import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.math.BigDecimal;

public class Quantity {
    public static void main(String[] args) throws Exception {
        String value = new BufferedReader(new InputStreamReader(System.in)).readLine();
        if (value == null || !value.matches("[0-9]{1,15}(\\.[0-9]{1,3})?")
                || new BigDecimal(value).signum() <= 0) {
            System.out.print("Enter a quantity greater than zero with up to 15 whole digits and 3 decimal places.");
        }
    }
}
