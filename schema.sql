IF OBJECT_ID('dbo.Bookings', 'U') IS NULL
CREATE TABLE dbo.Bookings (
    id int IDENTITY(101,1) PRIMARY KEY,
    party nvarchar(200) NOT NULL,
    item nvarchar(200) NOT NULL,
    qty decimal(18,3) NOT NULL CHECK (qty > 0),
    booked_on date NOT NULL
);

IF OBJECT_ID('dbo.Orders', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Orders (
        id int IDENTITY(101,1) PRIMARY KEY,
        booking_id int NOT NULL REFERENCES dbo.Bookings(id),
        qty decimal(18,3) NOT NULL CHECK (qty > 0),
        ordered_on date NOT NULL,
        remarks nvarchar(500) NULL
    );
    CREATE INDEX orders_by_booking ON dbo.Orders(booking_id) INCLUDE (qty);
END;
