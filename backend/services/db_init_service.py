"""
Database initialization service
Automatically creates PostgreSQL database if it doesn't exist
"""
import os
import sys
from dotenv import load_dotenv
import psycopg2
from psycopg2 import sql
from psycopg2.extensions import ISOLATION_LEVEL_AUTOCOMMIT
import logging

load_dotenv()

logger = logging.getLogger(__name__)

def parse_database_url(database_url: str) -> dict:
    """
    Parse PostgreSQL connection URL
    Format: postgresql://user:password@host:port/database
    """
    try:
        # Remove 'postgresql://' prefix
        url = database_url.replace('postgresql://', '')
        
        # Split user:password@host:port/database
        if '@' in url:
            credentials, location = url.split('@')
            if ':' in credentials:
                user, password = credentials.split(':', 1)
            else:
                user = credentials
                password = ''
        else:
            # No credentials provided
            user = 'postgres'
            password = ''
            location = url
        
        # Split host:port/database
        if '/' in location:
            host_port, database = location.split('/', 1)
        else:
            host_port = location
            database = 'postgres'
        
        # Split host and port
        if ':' in host_port:
            host, port = host_port.split(':')
        else:
            host = host_port
            port = '5432'
        
        # Remove query parameters from database name
        if '?' in database:
            database = database.split('?')[0]
        
        return {
            'user': user,
            'password': password,
            'host': host,
            'port': port,
            'database': database
        }
    except Exception as e:
        logger.error(f"Error parsing DATABASE_URL: {e}")
        return None

def check_database_exists(conn, database_name: str) -> bool:
    """Check if database exists"""
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT 1 FROM pg_database WHERE datname = %s",
            (database_name,)
        )
        exists = cursor.fetchone() is not None
        cursor.close()
        return exists
    except Exception as e:
        logger.error(f"Error checking if database exists: {e}")
        return False

def check_user_exists(conn, username: str) -> bool:
    """Check if PostgreSQL user exists"""
    try:
        cursor = conn.cursor()
        cursor.execute(
            "SELECT 1 FROM pg_roles WHERE rolname = %s",
            (username,)
        )
        exists = cursor.fetchone() is not None
        cursor.close()
        return exists
    except Exception as e:
        logger.error(f"Error checking if user exists: {e}")
        return False

def create_database_if_not_exists():
    """
    Create PostgreSQL database and user if they don't exist
    This runs automatically on application startup
    """
    database_url = os.getenv('DATABASE_URL')
    
    if not database_url:
        logger.error("DATABASE_URL not found in environment variables")
        return False
    
    # Check if using SQLite (skip auto-creation for SQLite)
    if 'sqlite' in database_url.lower():
        logger.info("Using SQLite database - auto-creation not needed")
        return True
    
    # Parse the database URL
    db_config = parse_database_url(database_url)
    
    if not db_config:
        logger.error("Failed to parse DATABASE_URL")
        return False
    
    target_database = db_config['database']
    target_user = db_config['user']
    target_password = db_config['password']
    
    logger.info(f"Checking PostgreSQL setup for database: {target_database}")
    
    try:
        # Connect to postgres database (default database)
        conn = psycopg2.connect(
            user=db_config['user'],
            password=db_config['password'],
            host=db_config['host'],
            port=db_config['port'],
            database='postgres'  # Connect to default postgres database
        )
        conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
        
        cursor = conn.cursor()
        
        # Check if user exists (if different from connection user)
        if target_user != db_config['user']:
            if not check_user_exists(conn, target_user):
                logger.info(f"Creating PostgreSQL user: {target_user}")
                if target_password:
                    cursor.execute(
                        sql.SQL("CREATE USER {} WITH PASSWORD %s").format(
                            sql.Identifier(target_user)
                        ),
                        (target_password,)
                    )
                else:
                    cursor.execute(
                        sql.SQL("CREATE USER {}").format(
                            sql.Identifier(target_user)
                        )
                    )
                logger.info(f"✅ User '{target_user}' created successfully")
            else:
                logger.info(f"✓ User '{target_user}' already exists")
        
        # Check if database exists
        if not check_database_exists(conn, target_database):
            logger.info(f"Creating database: {target_database}")
            
            # Create database
            cursor.execute(
                sql.SQL("CREATE DATABASE {}").format(
                    sql.Identifier(target_database)
                )
            )
            logger.info(f"✅ Database '{target_database}' created successfully")
            
            # Grant privileges to user
            cursor.execute(
                sql.SQL("GRANT ALL PRIVILEGES ON DATABASE {} TO {}").format(
                    sql.Identifier(target_database),
                    sql.Identifier(target_user)
                )
            )
            logger.info(f"✅ Privileges granted to '{target_user}'")
            
            # Connect to the new database to grant schema privileges
            cursor.close()
            conn.close()
            
            conn = psycopg2.connect(
                user=db_config['user'],
                password=db_config['password'],
                host=db_config['host'],
                port=db_config['port'],
                database=target_database
            )
            conn.set_isolation_level(ISOLATION_LEVEL_AUTOCOMMIT)
            cursor = conn.cursor()
            
            # Grant schema privileges
            cursor.execute(
                sql.SQL("GRANT ALL ON SCHEMA public TO {}").format(
                    sql.Identifier(target_user)
                )
            )
            cursor.execute(
                sql.SQL("ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO {}").format(
                    sql.Identifier(target_user)
                )
            )
            logger.info(f"✅ Schema privileges granted")
            
        else:
            logger.info(f"✓ Database '{target_database}' already exists")
        
        cursor.close()
        conn.close()
        
        logger.info("🎉 Database setup completed successfully!")
        return True
        
    except psycopg2.OperationalError as e:
        logger.error(f"❌ Database connection error: {e}")
        logger.error("Make sure PostgreSQL is running and credentials are correct")
        return False
    except Exception as e:
        logger.error(f"❌ Error during database setup: {e}")
        return False

def test_database_connection():
    """Test if we can connect to the target database"""
    database_url = os.getenv('DATABASE_URL')
    
    if not database_url:
        return False
    
    if 'sqlite' in database_url.lower():
        return True  # SQLite doesn't need connection testing
    
    db_config = parse_database_url(database_url)
    
    if not db_config:
        return False
    
    try:
        conn = psycopg2.connect(
            user=db_config['user'],
            password=db_config['password'],
            host=db_config['host'],
            port=db_config['port'],
            database=db_config['database']
        )
        conn.close()
        logger.info(f"✅ Successfully connected to database: {db_config['database']}")
        return True
    except Exception as e:
        logger.error(f"❌ Failed to connect to database: {e}")
        return False

if __name__ == "__main__":
    # Test the database initialization
    logging.basicConfig(level=logging.INFO)
    
    print("Testing database initialization...")
    success = create_database_if_not_exists()
    
    if success:
        print("\nTesting database connection...")
        test_database_connection()
    else:
        print("\n❌ Database initialization failed")
        sys.exit(1)





